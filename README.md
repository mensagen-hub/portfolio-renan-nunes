# Portfólio Renan Nunes

Site: https://mensagen-hub.github.io/portfolio-renan-nunes/ (propostas: `/proposta-b/`, `/proposta-c/`, `/proposta-d/`).
O site antigo (rnclabel.myportfolio.com) continua no ar até a versão final ser aprovada.

## Ver a prévia
```
cd site-novo && python3 -m http.server 8080
```
Abra http://localhost:8080

## Estrutura
- `content/projetos.mjs` — todo o texto, a ordem da seleção, o arquivo e as fichas técnicas.
- `_producao/media.py` — gera filmes, loops, capas e a abertura a partir do acervo original.
- `build.mjs` — gera `index.html` e uma página por case em `trabalhos/<slug>/` (link próprio para WhatsApp).
- `assets/site.css`, `assets/site.js` — design e movimento.
- `_producao/remakes-ia.md` — remakes com IA propostos, com prompt e orçamento (aguardando autorização).
- `revisao/` — página de revisão: decisões, antes e depois, pendências.

## Incluir uma campanha nova
1. Copie as peças para uma pasta em `R portifa/`.
2. Acrescente as linhas da campanha em `_producao/media.py` (FILMS / LOOPS / STILLS / IMAGES) e rode `python3 _producao/media.py`.
3. Copie um objeto em `content/projetos.mjs` (em `destaques` para a sequência principal, ou em `arquivo`).
4. Rode `node build.mjs`.

## Editar juntos
Mudança simples de texto (título, ideia, ficha técnica): edite `content/projetos.mjs` direto no GitHub (ícone de lápis) e avise — as páginas precisam ser regeradas com o build.

Mudança completa, no computador:
```
git pull
# edite content/projetos.mjs, assets/… ou acrescente mídia em media/<case>/
SITE_URL=https://mensagen-hub.github.io/portfolio-renan-nunes node build.mjs
git add -A && git commit -m "o que mudou" && git push
```
O GitHub Pages publica sozinho em 1 ou 2 minutos depois do push.

Brutos (vídeos baixados, Keynote extraído, originais de IA) ficam fora do repositório: as listas de origem estão em
`_producao/tridente/lista.txt` e `_producao/adobe/lista.txt`, e `_producao/media.py` recria a mídia a partir delas e do acervo.
Arquivo acima de 100 MB não sobe para o GitHub: comprima antes (o media.py já limita filmes a 1920 px).

## Publicar
Qualquer hospedagem estática (Netlify, Vercel, Cloudflare Pages, GitHub Pages). Defina o domínio antes do build
para as prévias de link do WhatsApp usarem imagem absoluta: `SITE_URL=https://seudominio.com.br node build.mjs`.
Para abrir sem servidor (duplo clique no index.html): `LOCAL=1 node build.mjs` — os links passam a apontar para `index.html`. Não publique essa versão.
A pasta `media/` (~gerada) precisa subir junto; `_producao/` e `R portifa/` não.
