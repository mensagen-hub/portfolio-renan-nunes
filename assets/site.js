// vindo de outra página com âncora (ex.: Contato): pula direto, sem rolar 30 mil px suavemente
if (location.hash) { const h = document.documentElement; h.style.scrollBehavior = 'auto'; addEventListener('load', () => { document.querySelector(location.hash)?.scrollIntoView(); h.style.scrollBehavior = '' }) }
// Portfólio Renan Nunes — montagem guiada pelo scroll, loops sob demanda, filmes com som só no play.
const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches
const celular = matchMedia('(max-width: 760px)').matches

// Abertura: escolhe corte horizontal/vertical e sincroniza a legenda do corte com o vídeo.
const hero = document.querySelector('[data-hero] video')
if (hero) {
  const vertical = matchMedia('(max-aspect-ratio: 4/5)').matches
  hero.src = vertical ? hero.dataset.srcV : hero.dataset.src
  if (reduz) hero.removeAttribute('autoplay'); else hero.play().catch(() => {})
  const link = document.querySelector('[data-corte]'), txt = document.querySelector('[data-corte-txt]')
  let atual = -1
  hero.addEventListener('timeupdate', () => {
    const i = window.ABERTURA.findIndex(c => hero.currentTime < c.ate)
    if (i === atual || i < 0) return
    atual = i; txt.textContent = window.ABERTURA[i].rotulo; link.href = `#${window.ABERTURA[i].case}`
    if (!document.getElementById(window.ABERTURA[i].case)) link.href = `trabalhos/${window.ABERTURA[i].case}/` + (location.protocol === "file:" ? "index.html" : "")
  })
}

// Loops mudos: só carregam e tocam quando estão perto da tela.
const loops = [...document.querySelectorAll('video[data-loop]')]
const io = new IntersectionObserver(es => es.forEach(e => {
  const v = e.target
  if (e.isIntersecting) {
    if (!v.src) v.src = celular ? v.dataset.loopSm : v.dataset.loop
    if (!reduz) v.play().catch(() => {})
  } else v.pause()
}), { rootMargin: '50% 0px' })
loops.forEach(v => io.observe(v))

// Cenas: progresso 0→1 de cada seção alta vira a variável --p; o CSS faz a montagem.
const cenas = [...document.querySelectorAll('[data-cena], [data-strip]')]
function quadro() {
  const vh = innerHeight
  for (const s of cenas) {
    const r = s.getBoundingClientRect()
    if (r.bottom < -vh || r.top > vh * 2) continue
    const p = s.hasAttribute('data-strip')
      ? Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)))
      : Math.min(1, Math.max(0, -r.top / (r.height - vh)))
    s.style.setProperty('--p', p.toFixed(4))
    if (s.classList.contains('cena--personagem')) s.dataset.passo = Math.min(5, Math.floor(p / .13))
  }
}
if (!reduz) {
  let pend = false
  addEventListener('scroll', () => { if (!pend) { pend = true; requestAnimationFrame(() => { quadro(); pend = false }) } }, { passive: true })
  addEventListener('resize', quadro); quadro()
}

// Peças que surgem ao entrar na tela.
const surge = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visivel'); surge.unobserve(e.target) } }), { rootMargin: '0px 0px -10% 0px' })
document.querySelectorAll('[data-surge]').forEach(el => surge.observe(el))

// Comparador render × evento (arrastar ou teclado).
document.querySelectorAll('.compara--arrasta input').forEach(inp => {
  inp.addEventListener('input', () => inp.parentElement.style.setProperty('--x', inp.value + '%'))
})

// Filmes: o som só existe depois do clique. Um filme por vez.
document.addEventListener('click', e => {
  const b = e.target.closest('[data-play]')
  if (!b) return
  document.querySelectorAll('.filme__tela video').forEach(v => v.pause())
  const v = document.createElement('video')
  Object.assign(v, { src: b.dataset.play, controls: true, autoplay: true, playsInline: true })
  b.replaceWith(v); v.focus()
})

// Índice em tela cheia.
const indice = document.getElementById('indice')
const abre = document.querySelectorAll('[data-abre-indice]')
function alterna(aberto) {
  indice.hidden = !aberto
  document.documentElement.style.overflow = aberto ? 'hidden' : ''
  abre.forEach(b => b.setAttribute('aria-expanded', aberto))
  if (aberto) indice.querySelector('a')?.focus()
  else abre[0]?.focus({ preventScroll: true })
}
abre.forEach(b => b.addEventListener('click', () => alterna(true)))
indice?.querySelector('[data-fecha-indice]').addEventListener('click', () => alterna(false))
addEventListener('keydown', e => { if (e.key === 'Escape' && !indice.hidden) alterna(false) })
indice?.addEventListener('click', e => { if (e.target.closest('a')) alterna(false) })

// Índice: filtro por tipo de trabalho; esconde o rótulo da seção que ficar vazia.
document.querySelectorAll('[data-filtro]').forEach(bt => bt.addEventListener('click', () => {
  const f = bt.dataset.filtro
  bt.parentElement.querySelectorAll('[data-filtro]').forEach(o => o.setAttribute('aria-pressed', o === bt))
  const grupo = bt.closest('[data-alvo]')  // proposta B filtra a grade; sem alvo, o índice
  document.querySelectorAll(grupo?.dataset.alvo || '.indice__lista').forEach(l => {
    let n = 0
    l.querySelectorAll('li').forEach(li => { const ok = !f || li.dataset.tags.split(' ').includes(f); li.hidden = !ok; n += ok })
    if (l.classList.contains('indice__lista')) { l.hidden = !n; l.previousElementSibling.hidden = !n }
  })
}))

// Case: setas ← → do teclado levam ao trabalho anterior/seguinte (fora de campos e com o índice fechado).
addEventListener('keydown', e => {
  if (e.altKey || e.metaKey || e.ctrlKey || /INPUT|TEXTAREA|VIDEO/.test(document.activeElement?.tagName) || (indice && !indice.hidden)) return
  document.querySelector(`[data-tecla="${e.key}"]`)?.click()
})

// Proposta C: troca a ordem de leitura da seleção (move os itens no DOM, para o Tab seguir a ordem visível)
document.querySelectorAll('[data-ordem]').forEach(bt => bt.addEventListener('click', () => {
  const l = document.querySelector('.c-lista')
  bt.dataset.ordem.split(' ').forEach(s => l.append(document.getElementById('c-' + s)))
  bt.parentElement.querySelectorAll('[data-ordem]').forEach(o => o.setAttribute('aria-pressed', o === bt))
  document.querySelector('.c-porque').textContent = bt.dataset.porque
}))

// Proposta D: setas do slider andam um painel
document.querySelectorAll('[data-desliza]').forEach(bt => bt.addEventListener('click', () => {
  const t = bt.parentElement.querySelector('.d-trilho')
  t.scrollBy({ left: +bt.dataset.desliza * t.firstElementChild.offsetWidth, behavior: reduz ? 'auto' : 'smooth' })
}))

// Troca de página: ao seguir o "Próximo", a capa dele é a que cresce até o topo do case seguinte (View Transitions).
addEventListener('pageswap', e => {
  if (!e.viewTransition) return
  document.querySelector('.case-topo__midia')?.style.setProperty('view-transition-name', 'none')
  const p = document.querySelector('.proximo')
  if (p && e.activation?.entry?.url === p.href) p.querySelector('img').style.viewTransitionName = 'capa'
})
// voltando pelo histórico (bfcache), a página volta com os nomes da saída: limpa
addEventListener('pageshow', e => { if (e.persisted) document.querySelectorAll('.case-topo__midia, .proximo img').forEach(el => el.style.viewTransitionName = '') })
