// NREL Engine – web version switch. Load this first on every page.
// On this computer (server.js at localhost) it does nothing. Anywhere else (GitHub Pages) it starts sw.js,
// which answers the api/... calls in the browser, and gives the pages a browser folder chooser.
(function () {
  'use strict';
  // localStorage 'nrel.web' = '1' tries the web version on this computer too (for testing)
  let force = false; try { force = localStorage.getItem('nrel.web') === '1'; } catch {}
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && location.protocol === 'http:' && !force;
  const W = window.NREL_WEB = { on: !local && 'serviceWorker' in navigator, ROOT: 'This browser' };
  if (!W.on) {   // served by server.js: make sure no web-version helper is left in between
    if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.getRegistrations()
      .then(rs => Promise.all(rs.map(r => r.unregister()))).then(() => location.reload());
    return;
  }

  // the first visit has no service worker yet: start it, then load the page again through it
  // resolves once sw.js answers this page's api/ calls (pages wait for it before reading data)
  W.ready = navigator.serviceWorker.controller ? Promise.resolve() : new Promise(ok => { navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true }); setTimeout(ok, 6000); });
  if (!navigator.serviceWorker.controller) {
    document.documentElement.style.visibility = 'hidden';
    navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => { document.documentElement.style.visibility = ''; });
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
    navigator.serviceWorker.ready.then(reg => { if (!navigator.serviceWorker.controller && reg.active) reg.active.postMessage('claim'); });
    setTimeout(() => { document.documentElement.style.visibility = ''; }, 6000);   // never stay blank
  } else navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => {});   // picks up a newer sw.js

  const KEEP = /\.(json|png|jpe?g|webp|gif|svg|mp4|webm|mov|txt)$/i, SKIP = /(^|\/)(\.|node_modules\/|\$)/, MAX = 60 * 1024 * 1024, LIMIT = 8000;

  // small progress box while files are copied into the browser
  function busy(text) {
    let el = document.getElementById('nrelWebBusy');
    if (!el) { el = document.createElement('div'); el.id = 'nrelWebBusy';
      el.style.cssText = 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:99999;background:#1d1d1d;color:#eee;border:1px solid #444;border-radius:8px;padding:10px 16px;font:13px/1.4 Inter,system-ui,sans-serif;box-shadow:0 8px 24px #0009';
      document.body.appendChild(el); }
    el.textContent = text; return () => el.remove();
  }

  // the browser's own folder window → { name, files:[{ rel, file }] }, or null when cancelled
  async function readFolder() {
    if (window.showDirectoryPicker) {
      let h; try { h = await showDirectoryPicker({ id: 'nrel', mode: 'read' }); } catch { return null; }
      const files = [];
      const walk = async (dir, pre) => { for await (const [n, e] of dir.entries()) {
        if (files.length >= LIMIT) return;
        if (e.kind === 'directory') { if (!SKIP.test(pre + n + '/')) await walk(e, pre + n + '/'); }
        else if (KEEP.test(n) && !SKIP.test(pre + n)) files.push({ rel: pre + n, file: await e.getFile() }); } };
      await walk(h, '');
      return { name: h.name, files };
    }
    return new Promise(done => {
      const i = document.createElement('input'); i.type = 'file'; i.webkitdirectory = true; i.multiple = true;
      i.onchange = () => { const all = [...i.files]; if (!all.length) return done(null);
        const name = all[0].webkitRelativePath.split('/')[0];
        done({ name, files: all.map(f => ({ rel: f.webkitRelativePath.split('/').slice(1).join('/'), file: f })).filter(x => KEEP.test(x.rel) && !SKIP.test(x.rel)).slice(0, LIMIT) }); };
      i.addEventListener('cancel', () => done(null)); i.click();
    });
  }
  function readFile(ext) {
    return new Promise(done => { const i = document.createElement('input'); i.type = 'file'; if (ext) i.accept = ext;
      i.onchange = () => done(i.files[0] || null); i.addEventListener('cancel', () => done(null)); i.click(); });
  }
  const api = (p, o) => fetch('api/' + p, o);
  W.setKV = (key, value) => api('web/kv', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key, value }) });

  // copy a chosen folder into the browser: "This browser\<folder name>"
  W.importFolder = async function () {
    const got = await readFolder(); if (!got) return '';
    const name = got.name.replace(/[\\/]/g, '_'), key = 'disk/' + name, files = got.files.filter(x => x.file.size <= MAX);
    const done = busy('Copying ' + files.length + ' files into this browser…');
    try {
      await api('web/rm?prefix=' + encodeURIComponent(key + '/'), { method: 'POST' });
      let n = 0, at = 0;
      const one = async () => { while (at < files.length) { const x = files[at++];
        await api('web/put?key=' + encodeURIComponent(key + '/' + x.rel), { method: 'PUT', body: x.file });
        if (++n % 25 === 0) busy('Copying files into this browser… ' + n + ' / ' + files.length); } };
      await Promise.all(Array.from({ length: 6 }, one));
    } finally { done(); }
    return W.ROOT + '\\' + name;
  };
  // stands in for the Windows folder / file window of server.js
  W.pick = async function (o) {
    if (o.kind === 'file') { const f = await readFile(o.ext); return f ? W.ROOT + '\\' + f.name : ''; }
    return W.importFolder();
  };
})();
