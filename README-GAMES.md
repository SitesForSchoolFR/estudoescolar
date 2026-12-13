# Cloud Gaming (games.html)

Página com o catálogo completo de jogos do **Godly OS** integrada ao Estudo Escolar.

## O que o SVG de entrada realmente era

A URL `cdn.jsdelivr.net/gh/donoEla/Godly-OS-Workspac---Github@v4.1.0/index.svg` é o
**single-file do Godly OS** (1,4 MB): um "sistema operacional" no navegador (React)
cujo app **Games** carrega o catálogo unificado de `dist/catalog.json` e o **Lumin SDK**
(`cdn.jsdelivr.net/gh/luminsdk/script@latest/lumin.min.js`).

## Fontes do catálogo (lidas do repositório, sem inventar)

- `dist/catalog.json` — **31.053 jogos** (64 fontes: Nebula, UGS, js13kGames, Godly OS,
  CVK, Hydra, Lumin, HTMLGames, GN-Math, DuckMath, Seraph etc.). A página busca esse
  arquivo do jsDelivr em tempo de execução (com fallback de tag), então o catálogo está
  sempre completo sem pesar o repositório do EE.
- `src/components/apps/CloudGamingApp.tsx` — **18 jogos cloud CloudMoon** (Roblox,
  Free Fire MAX, Minecraft etc.), lançados via `postMessage LAUNCH_GAME` para o app
  `CloudMoonApp/web` — replicado em `games.js`.
- Lumin: os 1.249 jogos da fonte "Lumin" já estão dentro do `catalog.json`.

## Método de integração

Iframe **sandboxado** (`allow-scripts allow-same-origin allow-popups allow-forms`,
sem `allow-top-navigation`) com o HTML do jogo escrito via `contentDocument.write()`.
A URL da página continua sendo a do Estudo Escolar. Se a leitura do HTML falhar (CORS),
cai para `iframe.src` direto; se em 5s nada carregar, o card marca
"Unavailable—try another" e a barra oferece "open in new tab".

## Fallbacks offline

`fallback-2048.html`, `fallback-snake.html` e `fallback-minesweeper.html` ficam no
repositório e funcionam sem internet — aparecem sempre na seção "Offline" e são o
plano B se o catálogo/Lumin estiver fora do ar.

## Arquivos

- `games.html` / `games.css` / `games.js` — a página
- `fallback-*.html` — jogos offline
- Link no menu `•••` da página principal ("Cloud Gaming")
