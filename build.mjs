// Gera o site estático: index.html + trabalhos/<slug>/index.html.
// Uso: node build.mjs   (depois de rodar _producao/media.py)
import { writeFileSync, mkdirSync, existsSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { pessoa as P, abertura, destaques, arquivo } from './content/projetos.mjs'

const SITE = process.env.SITE_URL || ''   // ex.: https://renannunes.com.br  (para og:image absoluta)
const IDX = process.env.LOCAL ? 'index.html' : ''   // prévia por file:// precisa do arquivo explícito
const todos = [...destaques, ...arquivo]
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
// versão no endereço do CSS/JS: HTML novo nunca encontra folha antiga no cache do visitante
const ver = f => `${f}?v=${createHash('md5').update(readFileSync(f)).digest('hex').slice(0, 8)}`
const CSS = ver('assets/site.css'), JS = ver('assets/site.js')
const pad = n => String(n).padStart(2, '0')
const m = (c, f) => `media/${c.slug}/${f}`

const probeCache = existsSync('_producao/probe.json') ? JSON.parse(readFileSync('_producao/probe.json', 'utf8')) : {}
function probe(path) {
  if (probeCache[path]) return probeCache[path]
  if (!existsSync(path)) { console.warn('faltando', path); return { w: 16, h: 9, d: 0 } }
  const o = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', path]))
  return (probeCache[path] = { w: o.streams[0].width, h: o.streams[0].height, d: Math.round(+o.format.duration) })
}
const dur = s => `${Math.floor(s / 60)}:${pad(s % 60)}`
const checa = p => { if (!existsSync(p)) console.warn('faltando', p); return p }
const dim = p => { const d = probe(p); return d.w ? ` width="${d.w}" height="${d.h}"` : '' }

// ---------- partes comuns ----------
const head = (b, { titulo, desc, img, url }) => `<!doctype html>
<html lang="pt-BR"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${SITE ? SITE + '/' : b}${img}">
${SITE ? `<meta property="og:url" content="${SITE}/${url}">` : ''}<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0d0c0b">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,300..900&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<link rel="icon" href="${b}assets/logo-r.svg" type="image/svg+xml">
<link rel="stylesheet" href="${b}${CSS}">
<script>document.documentElement.classList.add('js'); addEventListener('pagereveal', e => e.viewTransition?.ready.catch(() => {}))</script>
</head>`

// monograma R (redesenhado em vetor a partir da capa do R_.key); inline para herdar a cor do texto
const LOGO = readFileSync('assets/logo-r.svg', 'utf8').replace('<svg ', '<svg class="logo" aria-hidden="true" focusable="false" ').replace('<path ', '<path pathLength="1" ')
const topo = (b, casa) => `<header class="topo${casa ? ' topo--casa' : ''}">
  <a class="topo__nome" href="${b}index.html" aria-label="Renan Nunes — início">${LOGO}<b>Renan Nunes</b><span>Direção de arte · Head de criação</span></a>
  <nav><button class="topo__btn" data-abre-indice aria-expanded="false" aria-controls="indice">Trabalhos</button><a class="topo__link" href="${b}index.html#sobre">Sobre</a><a class="topo__btn topo__btn--cheio" href="${b}index.html#contato">Contato</a></nav>
</header>`

const indice = b => `<div class="indice" id="indice" hidden role="dialog" aria-modal="true" aria-label="Índice de trabalhos">
  <div class="indice__topo"><span class="mono">Índice — ${todos.length} trabalhos</span><button class="topo__btn" data-fecha-indice>Fechar ✕</button></div>
  <div class="indice__filtros" role="group" aria-label="Filtrar trabalhos"><button class="chip" aria-pressed="true" data-filtro="">Todos</button>${CATS.map(([k, n]) => `<button class="chip" aria-pressed="false" data-filtro="${k}">${n}</button>`).join('')}</div>
  <p class="mono indice__sec">Seleção</p>
  <ol class="indice__lista">${destaques.map((c, i) => item(b, c, i + 1)).join('')}</ol>
  <p class="mono indice__sec">Arquivo</p>
  <ol class="indice__lista indice__lista--arq">${arquivo.map((c, i) => item(b, c, destaques.length + i + 1)).join('')}</ol>
</div>`
// cor de texto legível sobre a cor da campanha quando o case não define `tinta` (contraste WCAG)
const tintaDe = c => {
  if (c.tinta) return c.tinta
  const [r, g, b] = [1, 3, 5].map(i => parseInt(c.cor.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
  const L = .2126 * r + .7152 * g + .0722 * b
  return (1.05 / (L + .05)) >= 4.5 ? '#fff' : '#000'
}
// categorias do filtro do índice, lidas do campo formato
const CATS = [['filme', 'Filmes', /filme|anima/i], ['kv', 'Key visual', /key visual|campanha|ponto de venda|editorial/i], ['social', 'Social', /social|conteúdo|digital|motion/i], ['personagem', 'Personagem', /personagem/i], ['live', 'Live marketing', /live|evento|ação de rua/i]]
const tags = c => CATS.filter(([, , re]) => re.test(c.formato)).map(([k]) => k).join(' ')
const item = (b, c, n) => `<li data-tags="${tags(c)}"><a href="${b}trabalhos/${c.slug}/${IDX}" style="--cor:${c.cor}">
  <img src="${b}${checa(m(c, c.capa))}"${dim(m(c, c.capa))} alt="" loading="lazy" decoding="async"><span class="mono">${pad(n)}</span><strong>${esc(c.cliente)}</strong><em>${esc(c.titulo)}</em><span class="mono indice__fmt">${esc(c.formato)}</span></a></li>`

// frase do manifesto em palavras; cada uma recebe sua posição (--i de 0 a 1) para acender em sequência
const acende = (forte, leve) => {
  const ps = [...forte.split(' ').map(w => [w, 0]), ...leve.split(' ').map(w => [w, 1])]
  return ps.map(([w, em], i) => `<span style="--i:${(i / ps.length).toFixed(3)}"${em ? ' class="m-leve"' : ''}>${esc(w)}</span>`).join(' ')
}
const contato = (b, grande) => `<section class="contato${grande ? ' contato--grande' : ''}" id="contato">
  <h2>${grande ? 'Vamos <em>conversar.</em>' : 'Quer uma ideia assim? <em>Vamos conversar.</em>'}</h2>
  <ul class="contato__links">
    <li><span class="mono">E-mail</span><a href="mailto:${P.email}">${P.email}</a></li>
    <li><span class="mono">WhatsApp</span><a href="https://wa.me/${P.whatsapp}" target="_blank" rel="noopener">${P.whatsappTexto} <span aria-hidden="true">↗</span></a></li>
    <li><span class="mono">Perfil</span><a href="${P.linkedin}" target="_blank" rel="noopener">LinkedIn <span aria-hidden="true">↗</span></a></li>
  </ul>
  <p class="contato__rodape mono">${LOGO}${P.nomeCompleto} · São Paulo · <button class="link" data-abre-indice>Índice de trabalhos</button></p>
</section>`

const fim = b => `${indice(b)}<script src="${b}${JS}" defer></script></body></html>`

const video = (b, src, cls = '', poster = '') => {
  const sm = src.replace(/\.mp4$/, '-sm.mp4')
  return `<video class="${cls}" muted loop playsinline preload="none" data-loop="${b}${checa(src)}" data-loop-sm="${b}${existsSync(sm) ? sm : src}"${poster ? ` poster="${b}${poster}"` : ''} aria-hidden="true"></video>`
}

// ---------- home ----------
function cena(b, c, n) {
  const capa = `${b}${checa(m(c, c.capa))}`
  const fundo = c.loop ? video(b, m(c, c.loop + '.mp4'), 'cena__video', m(c, c.capa)) : `<img class="cena__video" src="${capa}" alt="" loading="lazy">`
  const slate = `<div class="slate"><span class="mono">${pad(n)} / ${pad(destaques.length)}</span><span class="mono">${esc(c.formato)}</span></div>`
  const titulo = `<div class="cena__titulo"><p class="cena__cliente">${esc(c.cliente)}</p><h2>${esc(c.titulo)}</h2><p class="cena__frase">${esc(c.frase)}</p><a class="botao" href="${b}trabalhos/${c.slug}/${IDX}">Ver case${c.filmes ? ' e filmes' : ''} →</a></div>`
  const imgs = (c.cenaImgs || []).map((f, i) => `<img class="peca peca--${i}" src="${b}${checa(m(c, f))}" alt="" loading="lazy">`).join('')
  let corpo = ''
  if (c.cena === 'personagem') corpo = `<div class="falas">${c.falas.map(f => `<p>${esc(f)}</p>`).join('')}</div>`
  if (c.cena === 'compara') corpo = `<div class="compara compara--scroll"><img src="${b}${checa(m(c, c.compara[0][1]))}" alt="Evento"><img class="compara__a" src="${b}${checa(m(c, c.compara[0][0]))}" alt="Render 3D"><span class="mono compara__ra">Render 3D</span><span class="mono compara__rb">Evento</span><i class="compara__linha"></i></div>`
  return `<section class="cena cena--${c.cena}" id="${c.slug}" style="--cor:${c.cor};--tinta:${c.tinta}" data-cena>
  <div class="cena__palco"><div class="cena__cortina"></div>${fundo}${imgs}${corpo}${slate}${titulo}</div>
</section>`
}

function home() {
  const b = ''
  const hero = `<section class="hero" data-hero>
  <video class="hero__video" autoplay muted loop playsinline preload="auto" poster="media/abertura/hero-poster.jpg" data-src="media/abertura/hero.mp4" data-src-v="media/abertura/hero-vertical.mp4" aria-label="Abertura: cortes de filmes do portfólio"></video>
  <div class="hero__veu"></div>
  <div class="hero__texto">
    <h1><span>Renan</span><span>Nunes</span></h1>
    <p class="hero__funcao">${P.funcao}.<br>${P.linha}</p>
    <p class="hero__ctas"><a class="cta cta--cheio" href="#manifesto">Ver trabalhos ↓</a><a class="cta" href="https://wa.me/${P.whatsapp}" target="_blank" rel="noopener">Falar no WhatsApp ↗</a></p>
  </div>
  <a class="hero__corte mono" href="#${abertura[0].case}" data-corte><span class="hero__rec">●</span> <span data-corte-txt>${esc(abertura[0].rotulo)}</span></a>
  <a class="hero__rolar mono" href="#manifesto">Rolar ↓</a>
</section>
<script>window.ABERTURA=${JSON.stringify(abertura)}</script>`
  const manifesto = `<section class="manifesto" id="manifesto" data-strip>
  <p class="manifesto__frase">${acende('Uma ideia clara. Uma imagem que não sai da cabeça.', 'Há vinte e dois anos transformo ideias em filmes, personagens, eventos e campanhas, para marcas como Roku, Volkswagen, Giraffas, Embracon e Starbucks.')}</p>
  <dl class="manifesto__premios">${P.premios.map(([a, b]) => `<div><dt class="mono">${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
  <p class="mono manifesto__agencias">${P.agencias.join(' · ')}</p>
</section>`
  const arq = `<section class="arquivo" id="arquivo">
  <div class="arquivo__topo"><h2>Arquivo</h2><p class="mono">${arquivo.length} trabalhos</p></div>
  <ul class="arquivo__grade">${arquivo.map(c => `<li><a href="trabalhos/${c.slug}/${IDX}" style="--cor:${c.cor}"><img src="${checa(m(c, c.capa))}"${dim(m(c, c.capa))} alt="" loading="lazy" decoding="async"><strong>${esc(c.cliente)}</strong><span>${esc(c.titulo)}</span></a></li>`).join('')}</ul>
</section>`
  const sobre = `<section class="sobre" id="sobre">
  <p class="sobre__lema">Ideia que cabe <em>numa frase.</em><br>Execução que aguenta <em>ser vista de perto.</em></p>
  <div class="sobre__lado"><p class="mono">Sobre</p><img class="sobre__foto" src="media/sobre/retrato.webp" alt="Retrato de Renan Nunes" loading="lazy" width="747" height="751"></div>
  <div class="sobre__texto">
    <p>Sou diretor de arte e head de criação, com 22 anos de publicidade. Passei por ${P.agencias.slice(1).join(', ')} e, mais recentemente, pela Tridente.ag, onde liderei a equipe criativa. Na TED Live Marketing, coordenei um time de 15 pessoas criando experiências que aproximam marcas e pessoas.</p>
    <p>Junto criatividade, planejamento, estratégia e liderança de time para transformar ideia em resultado.</p>
    <p>No caminho vieram um Bronze em Outdoor em Cannes, 7 prêmios Caio em live marketing e o Ouro no Maio Amarelo, com a campanha de trânsito seguro da Fenaseg para a startup Thinkseg, à frente de marcas como Uber e Bradesco.</p>
    <p>Trabalhei para ${P.marcas}.</p>
    <p>Pai do Raví, a melhor conquista da minha vida.</p>
  </div>
</section>`
  const html = head(b, { titulo: `${P.nome} — ${P.funcao}`, desc: `${P.funcao}. ${P.linha}`, img: 'media/abertura/hero-poster.jpg', url: '' }) +
    `<body class="pg-casa">${topo(b, true)}<main>${hero}${manifesto}${destaques.map((c, i) => cena(b, c, i + 1)).join('')}${arq}${sobre}${contato(b, true)}</main>${fim(b)}`
  writeFileSync('index.html', html)
}

// ---------- página de case ----------
function bloco(b, c, k) {
  const img = (f, cls = '', k) => `<img${cls ? ` class="${cls}"` : ''} src="${b}${checa(m(c, f))}"${dim(m(c, f))} alt="" loading="lazy" decoding="async"${k != null ? ` style="--k:${k}"` : ''}>`
  const leg = k.legenda ? `<figcaption>${k.label ? `<span class="selo">${esc(k.label)}</span> ` : ''}${esc(k.legenda)}</figcaption>` : ''
  if (k.t === 'full') return `<figure class="b-full" data-surge>${img(k.src)}${leg}</figure>`
  if (k.t === 'grid') return `<figure class="b-grid" style="--cols:${k.cols}" data-surge>${k.items.map((f, i) => img(f, '', i)).join('')}${leg}</figure>`
  // posts de social dentro de um celular: a peça vista no formato em que circulou
  if (k.t === 'celular') return `<figure class="b-celular" data-surge><div class="b-celular__fila">${k.items.map(f => `<div class="celular"><div class="celular__tela celular__tela--feed"><p class="celular__perfil"><i style="background:${c.cor}"></i>${esc(c.cliente)}</p>${img(f)}<p class="celular__legenda"><i></i><i></i></p></div></div>`).join('')}</div>${leg}</figure>`
  // variação de KV: imagem gerada sem texto + título da campanha em tipografia real
  if (k.t === 'strip') return `<figure class="b-strip" data-strip><div class="b-strip__trilho">${k.items.map(f => img(f)).join('')}</div>${leg}</figure>`
  if (k.t === 'compare') return `<figure class="b-compare" data-surge><div class="compara compara--arrasta" style="--x:50%"><img src="${b}${checa(m(c, k.b))}" alt="${k.rb || 'Evento'}"><img class="compara__a" src="${b}${checa(m(c, k.a))}" alt="${k.ra || 'Render 3D'}"><span class="mono compara__ra">${k.ra || 'Render 3D'}</span><span class="mono compara__rb">${k.rb || 'Evento'}</span><i class="compara__linha"></i><input type="range" min="0" max="100" value="50" aria-label="Comparar ${(k.ra || 'Render 3D').toLowerCase()} e ${(k.rb || 'Evento').toLowerCase()}"></div>${leg}</figure>`
  return ''
}

function filmes(b, c) {
  if (!c.filmes?.length) return ''
  return `<section class="filmes"><h2 class="mono">Filmes</h2>${c.filmes.map(f => {
    const src = m(c, f.id + '.mp4'); const p = probe(checa(src))
    const vert = p.h > p.w  // story/reels: mostra dentro do celular
    return `<article class="filme${vert ? ' filme--vertical' : ''}">${vert ? '<div class="celular"><div class="celular__tela">' : ''}
    <div class="filme__tela" style="aspect-ratio:${p.w}/${p.h}">
      <button class="filme__play" data-play="${b}${src}" aria-label="Assistir ${esc(f.titulo)} com som">
        <img src="${b}${m(c, f.id + '-poster.jpg')}"${dim(m(c, f.id + '-poster.jpg'))} alt="" loading="lazy" decoding="async"><span class="filme__icone">▶</span>
      </button>
    </div>${vert ? '</div></div>' : ''}
    <div class="filme__info"><h3>${esc(f.titulo)} <span class="mono">${dur(p.d)}</span></h3>${f.nota ? `<p>${esc(f.nota)}</p>` : ''}</div>
  </article>`
  }).join('')}</section>`
}

function pagina(c, i, lista) {
  const b = '../../'
  const prox = lista[(i + 1) % lista.length], ant = lista[(i - 1 + lista.length) % lista.length]
  const capa = m(c, c.capa)
  // capa com texto próprio (KV): mostra a peça inteira e põe o título embaixo, nunca por cima. Com capaLimpa, volta ao sangrado.
  const kv = c.capaTexto && !c.capaLimpa
  const fundoTopo = c.capaLimpa ? m(c, c.capaLimpa) : capa
  const topoCase = `<section class="case-topo${kv ? ' case-topo--kv' : ''}" style="--cor:${c.cor};--tinta:${tintaDe(c)}">
  <div class="case-topo__midia">${c.loop && !c.capaLimpa ? video(b, m(c, c.loop + '.mp4'), 'case-topo__video', capa) : `<img class="case-topo__video" src="${b}${checa(fundoTopo)}"${dim(fundoTopo)} fetchpriority="high" alt="${kv ? esc(c.cliente + ' — ' + c.titulo) : ''}">`}</div>
  <div class="case-topo__texto"><p class="mono">${esc(c.formato)}</p><p class="case-topo__cliente">${esc(c.cliente)}</p><h1>${esc(c.titulo)}</h1></div>
</section>`
  const texto = `<section class="case-texto">
  <div><p class="mono">A ideia</p><p class="case-texto__ideia">${esc(c.ideia)}</p></div>
  ${c.execucao ? `<div><p class="mono">A execução</p><p>${esc(c.execucao)}</p></div>` : ''}
  ${c.papel ? `<div><p class="mono">Meu papel</p><p>${esc(c.papel)}</p></div>` : ''}
  ${c.resultado ? `<div><p class="mono">Resultado</p><p class="case-texto__resultado">${esc(c.resultado)}</p></div>` : ''}
</section>`
  const ficha = `<section class="ficha"><p class="mono">Ficha técnica</p><dl>${(c.capaLimpa ? [...c.ficha, ['Capa', 'Releitura autoral com IA, sem o texto do KV original']] : c.ficha).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></section>`
  const seguinte = `<a class="proximo" href="${b}trabalhos/${prox.slug}/${IDX}" style="--cor:${prox.cor};--tinta:${tintaDe(prox)}"><span class="mono">Próximo</span><strong>${esc(prox.cliente)}</strong><em>${esc(prox.titulo)}</em><img src="${b}${m(prox, prox.capa)}"${dim(m(prox, prox.capa))} alt="" loading="lazy" decoding="async"></a>`
  const html = head(b, { titulo: `${c.cliente} — ${c.titulo} | ${P.nome}`, desc: c.ideia.slice(0, 180), img: capa, url: `trabalhos/${c.slug}/` }) +
    `<body class="pg-case" style="--cor:${c.cor};--tinta:${tintaDe(c)}">${topo(b)}<main>${topoCase}${texto}${filmes(b, c)}<section class="blocos">${(c.capaLimpa && !JSON.stringify(c.blocos).includes(c.capa) ? [{ t: 'full', src: c.capa }, ...c.blocos] : c.blocos).map(k => bloco(b, c, k)).join('')}</section>${ficha}<nav class="vizinhos mono" aria-label="Outros trabalhos"><a href="${b}trabalhos/${ant.slug}/${IDX}" rel="prev" data-tecla="ArrowLeft">← ${esc(ant.cliente)}</a><button class="link" data-abre-indice>Todos os trabalhos</button><a href="${b}trabalhos/${prox.slug}/${IDX}" rel="next" data-tecla="ArrowRight">${esc(prox.cliente)} →</a></nav>${seguinte}${contato(b)}</main>${fim(b)}`
  mkdirSync(`trabalhos/${c.slug}`, { recursive: true })
  writeFileSync(`trabalhos/${c.slug}/index.html`, html)
}

// ---------- proposta B: galeria (tudo à vista, filtro na primeira dobra, os 3 mais fortes em destaque) ----------
function propostaB() {
  const b = '../'
  const card = (c, grande) => `<li data-tags="${tags(c)}" style="--cor:${c.cor}"><a class="g-card${grande ? ' g-card--grande' : ''}" href="${b}trabalhos/${c.slug}/${IDX}">
    <span class="g-card__midia"><img src="${b}${checa(m(c, c.capaLimpa || c.capa))}" alt="" loading="lazy">${grande && c.loop ? video(b, m(c, c.loop + '.mp4'), 'g-card__loop') : ''}</span>
    <span class="mono g-card__fmt">${esc(c.formato)}</span><strong>${esc(c.cliente)}</strong><span class="g-card__tit">${esc(c.titulo)}</span></a></li>`
  const [d1, d2, d3, ...resto] = destaques
  const html = head(b, { titulo: `${P.nome} — ${P.funcao} (proposta B)`, desc: `${P.funcao}. ${P.linha}`, img: 'media/abertura/hero-poster.jpg', url: 'proposta-b/' }) +
    `<body class="pg-b">${topo(b)}<main>
  <p class="b-aviso mono">Proposta B · galeria — <a href="${b}${IDX || 'index.html'}">ver proposta A (montagem)</a> · <a href="${b}proposta-c/${IDX}">C (índice)</a></p>
  <section class="b-abre">
    <h1>Uma ideia clara. <em>Uma imagem que não sai da cabeça.</em></h1>
    <div class="b-abre__lado"><p>${P.funcao}. ${P.linha}</p>
      <dl>${P.premios.map(([a, x]) => `<div><dt class="mono">${a}</dt><dd>${x}</dd></div>`).join('')}</dl>
      <p class="hero__ctas"><a class="cta cta--escuro" href="#trabalhos">Ver trabalhos ↓</a><a class="cta" href="https://wa.me/${P.whatsapp}" target="_blank" rel="noopener">WhatsApp ↗</a></p></div>
  </section>
  <ul class="g-destaques">${[d1, d2, d3].map(c => card(c, true)).join('')}</ul>
  <section class="g-todos" id="trabalhos">
    <div class="g-todos__topo"><h2>Trabalhos</h2><div class="indice__filtros" role="group" aria-label="Filtrar trabalhos" data-alvo=".g-grade"><button class="chip" aria-pressed="true" data-filtro="">Todos</button>${CATS.map(([k, n]) => `<button class="chip" aria-pressed="false" data-filtro="${k}">${n}</button>`).join('')}</div></div>
    <ul class="g-grade">${[...resto, ...arquivo].map(c => card(c)).join('')}</ul>
  </section>
  <p class="b-agencias mono">${P.agencias.join(' · ')}</p>
  ${contato(b, true)}</main>${fim(b)}`
  mkdirSync('proposta-b', { recursive: true })
  writeFileSync('proposta-b/index.html', html)
}

// ---------- proposta C: índice tipográfico (lista de nomes; a imagem aparece quando o nome é apontado) ----------
// ordens de leitura da seleção; o seletor na página reordena a lista para comparar
const ORDENS = [
  ['ritmo', 'Ritmo de linguagens', 'Nunca duas linguagens iguais em sequência: filme, personagem, evento, filme, animação. Mostra amplitude.', ['accor-rugby', 'roku', 'epson-one-experience', 'embracon-melhor-lance', 'tele-sena', 'thinkseg-maio-amarelo', 'giraffas', 'starbucks-dc', 'embracon-sonhar']],
  ['premios', 'Prêmios primeiro', 'Abre com o Ouro da Thinkseg e as 7 categorias do Caio: credencial antes de estilo.', ['thinkseg-maio-amarelo', 'epson-one-experience', 'accor-rugby', 'embracon-melhor-lance', 'tele-sena', 'roku', 'starbucks-dc', 'giraffas', 'embracon-sonhar']],
  ['rosto', 'Rosto conhecido', 'Abre com Cafu e Oscar Schmidt: reconhecimento imediato, prende quem só vai olhar 10 segundos. Era a ordem anterior.', ['embracon-melhor-lance', 'accor-rugby', 'roku', 'tele-sena', 'embracon-sonhar', 'epson-one-experience', 'giraffas', 'starbucks-dc', 'thinkseg-maio-amarelo']],
]
function propostaC() {
  const b = '../'
  const linha = (c, i) => `<li id="c-${c.slug}" style="--cor:${c.cor};--tinta:${tintaDe(c)}"><a href="${b}trabalhos/${c.slug}/${IDX}">
    <span class="mono c-n"></span><strong>${esc(c.cliente)}</strong><span class="c-tit">${esc(c.titulo)}</span><span class="mono c-fmt">${esc(c.formato)}</span>
    <img src="${b}${checa(m(c, c.capaLimpa || c.capa))}" alt="" loading="lazy"></a></li>`
  const [o0] = ORDENS
  const sel = o0[3].map(s => destaques.find(c => c.slug === s))
  const html = head(b, { titulo: `${P.nome} — ${P.funcao} (proposta C)`, desc: `${P.funcao}. ${P.linha}`, img: 'media/abertura/hero-poster.jpg', url: 'proposta-c/' }) +
    `<body class="pg-c">${topo(b)}<main>
  <p class="b-aviso mono">Proposta C · índice — <a href="${b}${IDX || 'index.html'}">A (montagem)</a> · <a href="${b}proposta-b/${IDX}">B (galeria)</a></p>
  <section class="c-abre">
    <h1>Ideia que cabe <em>numa frase.</em></h1>
    <p>${P.funcao}. ${P.linha}</p>
    <dl class="c-premios">${P.premios.map(([a, x]) => `<div><dt class="mono">${a}</dt><dd>${x}</dd></div>`).join('')}</dl>
  </section>
  <section class="c-sel" id="trabalhos">
    <div class="c-ordem"><p class="mono">Ordem de leitura</p><div class="indice__filtros" role="group" aria-label="Ordem dos trabalhos">${ORDENS.map(([k, n, why, l], i) => `<button class="chip" aria-pressed="${!i}" data-ordem="${l.join(' ')}" data-porque="${esc(why)}">${n}</button>`).join('')}</div>
    <p class="c-porque" aria-live="polite">${esc(o0[2])}</p></div>
    <ol class="c-lista">${sel.map(linha).join('')}</ol>
  </section>
  <section class="c-sel"><p class="mono c-sec">Arquivo — ${arquivo.length} trabalhos</p><ol class="c-lista c-lista--arq">${arquivo.map(linha).join('')}</ol></section>
  <p class="b-agencias mono">${P.agencias.join(' · ')}</p>
  ${contato(b, true)}</main>${fim(b)}`
  mkdirSync('proposta-c', { recursive: true })
  writeFileSync('proposta-c/index.html', html)
}

// ---------- proposta D: vitrine (faixa de cor, slider de cases, texto-manifesto, mosaico com tudo) ----------
function propostaD() {
  const b = '../'
  const midia = (c, loop) => `<img src="${b}${checa(m(c, c.capaLimpa || c.capa))}" alt="" loading="lazy">${loop && c.loop ? video(b, m(c, c.loop + '.mp4'), 'd-loop') : ''}`
  const painel = c => `<li><a class="d-painel" href="${b}trabalhos/${c.slug}/${IDX}" style="--cor:${c.cor};--tinta:${tintaDe(c)}">${midia(c, true)}
    <span class="d-painel__txt"><span class="mono">${esc(c.formato)}</span><strong>${esc(c.cliente)}</strong><span>${esc(c.titulo)}</span></span></a></li>`
  const tile = c => `<li><a class="d-tile" href="${b}trabalhos/${c.slug}/${IDX}"><span class="d-tile__img">${midia(c)}</span>
    <span class="d-tile__txt"><strong>${esc(c.cliente)}</strong><span>${esc(c.titulo)}</span></span></a></li>`
  const html = head(b, { titulo: `${P.nome} — ${P.funcao} (proposta D)`, desc: `${P.funcao}. ${P.linha}`, img: 'media/abertura/hero-poster.jpg', url: 'proposta-d/' }).replace('</head>', `<link rel="stylesheet" href="${b}assets/proposta-d.css">\n</head>`) +
    `<body class="pg-d"><script>if (sessionStorage.dIntro) document.body.classList.add('d-visto'); sessionStorage.dIntro = 1</script>
  <div class="d-intro" aria-hidden="true">${LOGO}<p>Renan Nunes</p></div>
  ${topo(b)}<main>
  <section class="d-slider" aria-label="Trabalhos em destaque">
    <ul class="d-trilho" tabindex="0">${destaques.map(painel).join('')}</ul>
    <button class="d-seta d-seta--ant" data-desliza="-1" aria-label="Trabalho anterior">←</button><button class="d-seta d-seta--prox" data-desliza="1" aria-label="Próximo trabalho">→</button>
  </section>
  <section class="d-ola" id="sobre">
    <p>Oi, eu sou o <a href="#contato">Renan Nunes</a>, diretor de arte e head de criação. Há 22 anos transformo ideias claras em imagens que não saem da cabeça: filme, personagem, evento e campanha. Passei por ${P.agencias.slice(0, -1).join(', ')} e ${P.agencias.at(-1)}, e no caminho vieram um Bronze em Cannes, 7 prêmios no Caio e o Ouro do Maio Amarelo com a Thinkseg.</p>
    <p>Bora conversar? Manda um oi em <a href="mailto:${P.email}">${P.email}</a>.</p>
    <p class="b-aviso mono">Proposta D · vitrine — <a href="${b}${IDX || 'index.html'}">A</a> · <a href="${b}proposta-b/${IDX}">B</a> · <a href="${b}proposta-c/${IDX}">C</a></p>
  </section>
  <section id="trabalhos" class="d-todos"><h2>Todos os trabalhos <span class="mono">${todos.length}</span></h2><ul class="d-mosaico">${todos.map(tile).join('')}</ul></section>
  ${contato(b, true)}</main>${fim(b)}`
  mkdirSync('proposta-d', { recursive: true })
  writeFileSync('proposta-d/index.html', html)
}

home()
propostaB()
propostaC()
propostaD()
destaques.forEach((c, i) => pagina(c, i, destaques))
arquivo.forEach((c, i) => pagina(c, i, arquivo))
writeFileSync('_producao/probe.json', JSON.stringify(probeCache, null, 1))
console.log('ok:', 1 + todos.length, 'páginas')
