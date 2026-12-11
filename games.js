/* Cloud Gaming — catálogo completo Godly OS (31.053) + CloudMoon (18) + offline.
   Método: iframe sandboxado com conteúdo escrito via contentDocument.write()
   (a URL da página continua sendo a do Estudo Escolar). */
'use strict';
const SVG_URL = 'https://cdn.jsdelivr.net/gh/donoEla/Godly-OS-Workspac---Github@v4.1.0/index.svg?h=2464';
const REPO_URL = 'https://github.com/donoEla/Godly-OS-Workspac---Github';
const CATALOG_URLS = [
  'https://cdn.jsdelivr.net/gh/donoEla/Godly-OS-Workspac---Github@main/dist/catalog.json',
  'https://cdn.jsdelivr.net/gh/donoEla/Godly-OS-Workspac---Github@v4.1.0/dist/catalog.json'
];
const CLOUDMOON_URL = 'https://cdn.jsdelivr.net/gh/CloudMoonApp/web@main/261014.svg';
const CLOUDMOON_GAMES = ['Roblox','Free Fire MAX','Brawl Stars','Subway Surfers','Call of Duty: Mobile','Genshin Impact','PUBG Mobile','Minecraft','Honkai: Star Rail','EA SPORTS FC Mobile','League of Legends: Wild Rift','Among Us','Stumble Guys','Asphalt 9: Legends','Clash of Clans','Clash Royale','Mobile Legends: Bang Bang','Geometry Dash'];
const OFFLINE = [
  { name: '2048 (offline)', url: 'fallback-2048.html', source: 'Offline EE' },
  { name: 'Snake (offline)', url: 'fallback-snake.html', source: 'Offline EE' },
  { name: 'Minesweeper (offline)', url: 'fallback-minesweeper.html', source: 'Offline EE' }
];
const $ = s => document.querySelector(s);
const statusEl = $('#g-status');
const setStatus = t => { statusEl.textContent = t; };
let ALL = [], view = [], shown = 0;
const BATCH = 48;
let currentUrl = '';

function esc(t) { const d = document.createElement('div'); d.textContent = t || ''; return d.innerHTML; }

function cardHTML(g, kind) {
  const img = g.image ? `<img loading="lazy" decoding="async" src="${esc(g.image)}" alt="" onerror="this.remove()">` : '';
  return `<article class="g-card" data-kind="${kind}">${img}<div class="b"><span class="src">${esc(g.source || kind)}</span><h3>${esc(g.name)}</h3><span class="warn">Unavailable—try another.</span><button type="button">Jogar</button></div></article>`;
}
function bindCards(container, list, kind, onLaunch) {
  [...container.children].forEach((el, i) => {
    el.querySelector('button').onclick = () => onLaunch(list[i], el);
  });
}

/* ---------- Player: iframe sandboxado + document.write ---------- */
const player = $('#player'), frame = $('#p-frame'), pStatus = $('#p-status'), pTitle = $('#p-title');
let loadTimer = null, loadedFlag = false;
frame.addEventListener('load', () => { loadedFlag = true; pStatus.textContent = 'Connected'; clearTimeout(loadTimer); });

function openPlayer(title) {
  player.hidden = false; loadedFlag = false;
  pTitle.textContent = title; pStatus.textContent = 'Connecting…';
  document.body.style.overflow = 'hidden';
}
function armFailTimer(cardEl) {
  clearTimeout(loadTimer);
  loadTimer = setTimeout(() => {
    if (!loadedFlag) {
      pStatus.textContent = 'Blocked by browser—open in new tab.';
      if (cardEl) cardEl.classList.add('failed');
    }
  }, 5000);
}
async function launch(g, cardEl) {
  openPlayer(g.name); currentUrl = g.url; armFailTimer(cardEl);
  try {
    const r = await fetch(g.url);
    if (!r.ok) throw new Error('http ' + r.status);
    let html = await r.text();
    if (!html || html.length < 20) throw new Error('vazio');
    const base = g.url.substring(0, g.url.lastIndexOf('/') + 1);
    if (!/<base\b/i.test(html)) html = html.replace(/<head[^>]*>/i, x => x + `<base href="${base}">`);
    frame.src = 'about:blank';
    const doc = frame.contentDocument;
    doc.open(); doc.write(html); doc.close();
  } catch (e) {
    // Sem leitura (CORS): carrega a URL direto no iframe sandboxado
    try { frame.src = g.url; } catch (_) { pStatus.textContent = 'Blocked by browser—open in new tab.'; }
  }
}
function launchCloud(title) {
  openPlayer(title + ' (CloudMoon)'); currentUrl = CLOUDMOON_URL; armFailTimer(null);
  frame.src = CLOUDMOON_URL;
  const send = () => { try { frame.contentWindow.postMessage({ type: 'LAUNCH_GAME', title }, '*'); } catch (_) {} };
  setTimeout(send, 2500); setTimeout(send, 5000);
}
$('#p-close').onclick = () => { player.hidden = true; frame.src = 'about:blank'; document.body.style.overflow = ''; clearTimeout(loadTimer); };
$('#p-newtab').onclick = () => { if (currentUrl) window.open(currentUrl, '_blank', 'noopener'); };

/* ---------- Grade principal ---------- */
function renderMore() {
  const slice = view.slice(shown, shown + BATCH); shown += slice.length;
  const div = document.createElement('div');
  div.innerHTML = slice.map(g => cardHTML(g, 'catalog')).join('');
  const grid = $('#g-grid');
  [...div.children].forEach(el => grid.appendChild(el));
  bindCards(grid, view.slice(0, shown), 'catalog', launch);
  $('#g-sentinel').textContent = shown >= view.length ? `Fim do catálogo — ${view.length.toLocaleString('pt-BR')} jogos` : 'Carregando mais…';
}
function applyFilter() {
  const q = $('#g-search').value.trim().toLowerCase();
  const src = $('#g-source').value;
  view = ALL.filter(g => (!src || g.source === src) && (!q || g.name.toLowerCase().includes(q)));
  shown = 0; $('#g-grid').innerHTML = '';
  $('#g-count').textContent = `${view.length.toLocaleString('pt-BR')} jogos`;
  renderMore();
}

async function init() {
  // Offline sempre disponível (fallback se tudo falhar)
  $('#offline-grid').innerHTML = OFFLINE.map(g => cardHTML(g, 'offline')).join('');
  bindCards($('#offline-grid'), OFFLINE, 'offline', launch);
  // CloudMoon
  $('#cloud-grid').innerHTML = CLOUDMOON_GAMES.map(t => cardHTML({ name: t, source: 'CloudMoon · WebRTC' }, 'cloud')).join('');
  [...$('#cloud-grid').children].forEach((el, i) => { el.querySelector('button').onclick = () => launchCloud(CLOUDMOON_GAMES[i]); });

  // 1) Confere o SVG de entrada do Godly OS
  setStatus('Connecting…');
  try {
    const r = await fetch(SVG_URL);
    if (!r.ok) throw new Error('svg');
    const svgText = await r.text();
    const sec = document.createElement('section'); sec.className = 'g-sec';
    sec.innerHTML = `<h2>🌌 Godly OS — sistema completo (SVG)</h2><div class="g-grid"><article class="g-card"><div class="b"><span class="src">Godly OS</span><h3>Godly OS (janela do sistema com o app Games/Lumin)</h3><button type="button">Abrir Godly OS</button></div></article></div>`;
    sec.querySelector('button').onclick = () => { openPlayer('Godly OS'); armFailTimer(null); frame.src = 'about:blank'; const d = frame.contentDocument; d.open(); d.write(svgText); d.close(); };
    document.body.insertBefore(sec, document.querySelectorAll('.g-sec')[2]);
    setStatus('Connected');
  } catch (e) {
    setStatus('SVG do Godly OS indisponível — abra manualmente: ' + REPO_URL);
  }

  // 2) Catálogo completo (31.053) do CDN
  let data = null;
  for (const u of CATALOG_URLS) {
    try { const r = await fetch(u); if (r.ok) { data = await r.json(); break; } } catch (e) { /* tenta o próximo */ }
  }
  if (!data) {
    setStatus('Game engine unavailable — jogue os offline acima.');
    $('#g-count').textContent = 'catálogo indisponível';
    return;
  }
  const seen = new Set();
  ALL = data.filter(g => {
    if (!g || !g.name || !g.url) return false;
    const k = g.url + '|' + g.name;
    if (seen.has(k)) return false;
    seen.add(k); return true;
  }).map(g => ({ name: g.name, url: g.url, image: g.image || '', source: g.source || 'Godly OS' }));
  const counts = {};
  ALL.forEach(g => counts[g.source] = (counts[g.source] || 0) + 1);
  $('#g-source').innerHTML = '<option value="">Todas as fontes</option>' + Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([s, n]) => `<option value="${esc(s)}">${esc(s)} (${n.toLocaleString('pt-BR')})</option>`).join('');
  setStatus('Connected');
  applyFilter();

  let searchT;
  $('#g-search').addEventListener('input', () => { clearTimeout(searchT); searchT = setTimeout(applyFilter, 180); });
  $('#g-source').addEventListener('change', applyFilter);
  new IntersectionObserver(es => { if (es[0].isIntersecting && shown < view.length) renderMore(); }, { rootMargin: '600px' }).observe($('#g-sentinel'));
}
document.addEventListener('DOMContentLoaded', init);
