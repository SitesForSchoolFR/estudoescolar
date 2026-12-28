/* Build a portable copy from the published first-party files on demand. */
(function () {
  'use strict';
  const code = document.getElementById('portable-code');
  const status = document.getElementById('portable-status');
  if (!code || !status) return;
  const sourceBase = new URL('.', document.baseURI).href;
  let pending = null;

  async function read(path) {
    const response = await fetch(new URL(path, sourceBase).href, { cache: 'no-cache' });
    if (!response.ok) throw new Error('Não foi possível carregar um arquivo do site (HTTP ' + response.status + ').');
    return response.text();
  }
  function safeScript(text) { return text.replace(/<\/script/gi, '<\\/script'); }

  async function build() {
    if (code.value) return code.value;
    if (pending) return pending;
    status.textContent = 'Preparando o HTML e o catálogo. Pode levar alguns segundos…';
    pending = (async () => {
      const [source, css, games, mirrors] = await Promise.all([
        read('index.html'), read('assets/css/styles.css'), read('data/games.json'), read('data/mirrors.json')
      ]);
      const doc = new DOMParser().parseFromString(source, 'text/html');
      const cssLink = doc.querySelector('link[rel="stylesheet"][href="assets/css/styles.css"]');
      const scripts = Array.from(doc.querySelectorAll('script[src^="assets/js/"]'));
      if (!cssLink || !scripts.length || !doc.querySelector('#gate')) throw new Error('A página de origem está incompleta.');
      const files = await Promise.all(scripts.map(script => read(script.getAttribute('src'))));
      const base = doc.createElement('base');
      base.href = sourceBase;
      doc.head.prepend(base);
      const style = doc.createElement('style');
      style.textContent = css.replace(/<\/style/gi, '<\\/style');
      cssLink.replaceWith(style);
      const packed = doc.createElement('script');
      packed.type = 'application/json'; packed.id = 'ee-packaged-data';
      packed.textContent = JSON.stringify({ games: JSON.parse(games), mirrors: JSON.parse(mirrors) }).replace(/</g, '\\u003c');
      scripts[0].before(packed);
      scripts.forEach((script, i) => {
        script.removeAttribute('src');
        script.textContent = safeScript(files[i]);
      });
      return '<!DOCTYPE html>\n' + doc.documentElement.outerHTML;
    })();
    try {
      code.value = await pending;
      status.textContent = 'HTML pronto. Você pode copiar ou baixar o arquivo.';
      return code.value;
    } catch (error) {
      status.textContent = 'Não foi possível gerar o HTML. Confira a conexão e tente novamente.';
      throw error;
    } finally { pending = null; }
  }

  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try { await navigator.clipboard.writeText(text); return true; } catch (_) {}
    }
    const temp = document.createElement('textarea');
    temp.value = text; temp.setAttribute('readonly', '');
    temp.style.cssText = 'position:fixed;left:-9999px;top:0';
    document.body.appendChild(temp); temp.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (_) {}
    temp.remove();
    return ok;
  }
  document.getElementById('portable-generate').addEventListener('click', () => { build().catch(() => {}); });
  document.getElementById('portable-copy').addEventListener('click', async () => {
    try {
      const text = await build();
      if (await copyText(text)) status.textContent = 'HTML copiado.';
      else { code.focus(); code.select(); status.textContent = 'Cópia automática bloqueada. O código foi selecionado para copiar manualmente.'; }
    } catch (_) {}
  });
  document.getElementById('portable-download').addEventListener('click', async () => {
    try {
      const text = await build();
      const url = URL.createObjectURL(new Blob([text], { type: 'text/html;charset=utf-8' }));
      const link = document.createElement('a'); link.href = url; link.download = 'estudo-escolar.html';
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      status.textContent = 'Download iniciado.';
    } catch (_) {}
  });
  document.getElementById('copy-portable-embed').addEventListener('click', async () => {
    const ok = await copyText(document.getElementById('portable-embed').textContent);
    status.textContent = ok ? 'Iframe copiado.' : 'Cópia bloqueada. Selecione e copie o iframe manualmente.';
  });
})();
