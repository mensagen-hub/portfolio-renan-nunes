# Portfólio Renan Nunes — nova versão (prévia)

Cópia nova, separada do acervo. Nada em `R portifa/` é alterado; o site atual (myportfolio) continua no ar.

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

## Publicar
Qualquer hospedagem estática (Netlify, Vercel, Cloudflare Pages, GitHub Pages). Defina o domínio antes do build
para as prévias de link do WhatsApp usarem imagem absoluta: `SITE_URL=https://seudominio.com.br node build.mjs`.
Para abrir sem servidor (duplo clique no index.html): `LOCAL=1 node build.mjs` — os links passam a apontar para `index.html`. Não publique essa versão.
A pasta `media/` (~gerada) precisa subir junto; `_producao/` e `R portifa/` não.
