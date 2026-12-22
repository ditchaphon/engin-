// NREL Engine – web version (GitHub Pages and other static hosting).
// This service worker stands in for server.js: it answers the pages' api/... calls and keeps the
// files people import or save in this browser (IndexedDB). Nothing leaves the browser.
// Only registered when the pages are NOT served by server.js on this computer (see web.js).
'use strict';
const ROOT = 'This browser';                 // shown as the top of the folder chooser
const IMG = /\.(png|jpe?g|webp|gif|svg)$/i;
const TYPES = { json: 'application/json; charset=utf-8', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif',
  svg: 'image/svg+xml', mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', txt: 'text/plain; charset=utf-8', exe: 'application/octet-stream' };
const typeOf = p => TYPES[(p.split('.').pop() || '').toLowerCase()] || 'application/octet-stream';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => { if (e.data === 'claim') e.waitUntil(self.clients.claim()); });   // a page that loaded without us asks to be taken over

// ---------- storage: one IndexedDB store of files (key = path) and one of settings ----------
let dbP = null;
function db() {
  return dbP || (dbP = new Promise((ok, bad) => {
    const r = indexedDB.open('nrel-web', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('files'); r.result.createObjectStore('kv'); };
    r.onsuccess = () => ok(r.result); r.onerror = () => bad(r.error);
  }));
}
async function tx(store, mode, fn) {
  const d = await db();
  return new Promise((ok, bad) => { const t = d.transaction(store, mode), s = t.objectStore(store); let out; Promise.resolve(fn(s)).then(v => out = v);
    t.oncomplete = () => ok(out); t.onerror = () => bad(t.error); t.onabort = () => bad(t.error); });
}
const req = r => new Promise((ok, bad) => { r.onsuccess = () => ok(r.result); r.onerror = () => bad(r.error); });
const getFile = k => tx('files', 'readonly', s => req(s.get(k)));
const putFile = (k, blob) => tx('files', 'readwrite', s => { s.put({ blob, type: blob.type || typeOf(k), mtime: Date.now() }, k); });
const delFile = k => tx('files', 'readwrite', s => { s.delete(k); });
const keys = prefix => tx('files', 'readonly', s => req(s.getAllKeys(IDBKeyRange.bound(prefix, prefix + '￿'))));
const delPrefix = prefix => tx('files', 'readwrite', s => { s.delete(IDBKeyRange.bound(prefix, prefix + '￿')); });
const getKV = (k, d) => tx('kv', 'readonly', s => req(s.get(k))).then(v => v === undefined ? d : v);
const setKV = (k, v) => tx('kv', 'readwrite', s => { s.put(v, k); });
async function readJSON(k) { const f = await getFile(k); if (!f) return null; try { return JSON.parse(await f.blob.text()); } catch { return null; } }

// "This browser\Winter Cup\games" <-> "disk/Winter Cup/games"
const toKey = p => { const parts = String(p || '').split(/[\\/]+/).filter(Boolean); if (parts[0] === ROOT) parts.shift(); return ['disk', ...parts].join('/'); };
const toPath = k => [ROOT, ...k.split('/').slice(1)].join('\\');
const norm = s => s.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z]/g, '');

// ---------- responses ----------
const H = { 'Cache-Control': 'no-store' };
const json = (code, o) => new Response(JSON.stringify(o), { status: code, headers: { ...H, 'Content-Type': TYPES.json } });
const fileResp = f => new Response(f.blob, { status: 200, headers: { ...H, 'Content-Type': f.type || 'application/octet-stream' } });

// folders and files directly inside a disk/... key
async function listDir(dirKey) {
  const all = await keys(dirKey + '/'), dirs = new Set(), files = [];
  for (const k of all) { const rest = k.slice(dirKey.length + 1), i = rest.indexOf('/'); if (i < 0) files.push(rest); else dirs.add(rest.slice(0, i)); }
  return { dirs: [...dirs], files, all };
}
const tourList = () => getKV('tours', []);

// hero / item picture folders found inside the folder chosen with "Find hero pictures"
async function heroFolders() {
  const root = await getKV('heroRoot', ''); const out = { icon: '', card: '', pick: '', ban: '', item: '' };
  if (!root) return out;
  const rk = toKey(root), all = await keys(rk + '/'), dirs = new Set();
  for (const k of all) { const p = k.split('/'); for (let i = rk.split('/').length + 1; i < p.length; i++) dirs.add(p.slice(0, i).join('/')); }
  const find = re => [...dirs].find(d => re.test(d.split('/').pop())) || '';
  out.icon = find(/^icon\s*300/i); out.card = find(/^pick\s*158/i); out.pick = find(/^pick\s*45/i); out.ban = find(/^ban\s*30/i);
  out.item = [...dirs].find(d => /\/rovdetect\/item$/i.test(d)) || find(/^items?$/i);
  if (!out.pick && all.some(k => k.lastIndexOf('/') === rk.length && IMG.test(k))) out.pick = rk;   // the 45x45 folder itself was chosen
  return out;
}

async function api(rel, url, request) {
  const q = url.searchParams, m = request.method, route = rel.slice(4), tour = q.get('tour') || '';
  const projBase = tour ? 'tours/' + tour : 'project';
  const body = async () => { try { return JSON.parse(await request.text() || '{}'); } catch { return {}; } };

  if (route === 'health') return json(200, { ok: true, app: 'nrel-web', web: true });

  // ---- web-only helpers used by web.js (import a folder into this browser) ----
  if (route === 'web/put' && m === 'PUT') { await putFile(q.get('key'), await request.blob()); return json(200, { ok: true }); }
  if (route === 'web/rm' && m === 'POST') { const p = q.get('prefix'); if (p && p.startsWith('disk/')) await delPrefix(p); return json(200, { ok: true }); }
  if (route === 'web/kv' && m === 'POST') { const o = await body(); await setKV(o.key, o.value); return json(200, { ok: true }); }
  if (route === 'web/kv' && m === 'GET') return json(200, { value: await getKV(q.get('key'), null) });

  // ---- Tournament Manager ----
  if (route === 'tm/tours') {
    const list = await tourList(), out = [];
    for (let i = 0; i < list.length; i++) {
      const k = toKey(list[i]), t = await readJSON(k + '/tournament.json');
      const games = [];
      for (const g of (await listDir(k + '/games')).files.filter(f => /\.json$/i.test(f))) { const j = await readJSON(k + '/games/' + g); if (j) { j._file = g; games.push(j); } }
      out.push({ index: i, folder: list[i], ok: !!t, tournament: t, teams: await readJSON(k + '/teams.json') || [], series: await readJSON(k + '/series.json') || [], games });
    }
    return json(200, { tours: out });
  }
  if (route === 'tm/file') {
    const dir = (await tourList())[+q.get('t')]; if (!dir) return json(404, { error: 'No such tournament.' });
    const p = String(q.get('p') || '').replace(/\\/g, '/'); if (p.includes('..') || !IMG.test(p)) return json(403, { error: 'Pictures inside the tournament folder only.' });
    const f = await getFile(toKey(dir) + '/' + p); return f ? fileResp(f) : json(404, { error: 'Picture not found.' });
  }
  // hero / item pictures that ship with the website (asset/), used until a folder is imported in this browser
  const bundled = p => fetch(new URL('asset/' + p, self.registration.scope));
  if (route === 'tm/heroes' && !(await getKV('heroRoot', ''))) {
    const r = await bundled('heroes.json'); if (!r.ok) return json(200, { heroes: [], items: [], folders: {}, detect: 'Web version (simulated)', toursHome: ROOT });
    const j = await r.json(), site = k => 'Website/asset/' + k;
    return json(200, { ...j, folders: { icon: site('icon'), card: site('card'), pick: site('pick'), ban: site('ban'), item: site('item') }, detect: await getKV('detect', '') || 'Web version (simulated)', toursHome: ROOT });
  }
  if (route === 'tm/pic' && !(await getKV('heroRoot', ''))) {
    const kind = q.get('kind'), f = String(q.get('f') || '');
    if (!/^(icon|card|pick|ban|item)$/.test(kind)) return json(404, { error: 'Unknown picture kind.' });
    if (f.includes('..') || !IMG.test(f)) return json(403, { error: 'Pictures only.' });
    return bundled(kind + '/' + f.split('/').map(encodeURIComponent).join('/'));
  }
  if (route === 'tm/heroes') {
    const F = await heroFolders(), imgs = async d => d ? (await listDir(d)).files.filter(f => IMG.test(f)) : [];
    const index = async d => { const o = {}; for (const f of await imgs(d)) o[norm(f)] = f; return o; };
    const icon = await index(F.icon), pick = await index(F.pick), card = await index(F.card), ban = await index(F.ban);
    const heroes = (await imgs(F.pick)).map(f => f.replace(/\.[^.]+$/, '')).filter(n => !/^(blue|red|hero|none|ban)$/i.test(n))
      .map(n => { const k = norm(n); return { name: n, icon: icon[k] || '', pick: pick[k] || '', card: card[k] || '', ban: ban[k] || '' }; });
    const items = [];
    if (F.item) for (const cat of (await listDir(F.item)).dirs) {
      const seen = new Set();
      for (const f of (await imgs(F.item + '/' + cat)).sort((a, b) => /\.png$/i.test(b) - /\.png$/i.test(a))) {
        const name = f.replace(/\.[^.]+$/, '').replace(/_27s/g, "'s").replace(/_s_/g, "'s ").replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
        const key = norm(name); if (seen.has(key)) continue; seen.add(key);
        items.push({ name: name.charAt(0).toUpperCase() + name.slice(1), cat, file: cat + '/' + f });
      }
    }
    const folders = {}; for (const [k, v] of Object.entries(F)) folders[k] = v ? toPath(v) : '';
    return json(200, { heroes, items, folders, detect: await getKV('detect', '') || 'Web version (simulated)', toursHome: ROOT });
  }
  if (route === 'tm/pic') {
    const F = await heroFolders(), d = F[q.get('kind')]; if (!d) return json(404, { error: 'Unknown picture kind.' });
    const f = String(q.get('f') || ''); if (f.includes('..') || !IMG.test(f)) return json(403, { error: 'Pictures only.' });
    const r = await getFile(d + '/' + f); return r ? fileResp(r) : json(404, { error: 'Picture not found.' });
  }
  if (route === 'tm/media') {
    const f = String(q.get('p') || ''); if (!/\.(webm|mp4|mov|png|jpe?g|webp)$/i.test(f)) return json(403, { error: 'Videos and pictures only.' });
    const r = await getFile(toKey(f)); return r ? fileResp(r) : json(404, { error: 'Video not found.' });
  }
  if (route === 'tm/ls') {
    const want = (q.get('ext') || '').toLowerCase().split(',').filter(Boolean);
    const places = [{ name: 'Imported folders', path: ROOT }], drives = [];
    const start = q.get('start') || '', pth = q.get('path') || (start && start.split(/[\\/]+/)[0] === ROOT ? start : ROOT);
    const k = toKey(pth), L = await listDir(k);
    if (k !== 'disk' && !L.all.length) return json(404, { error: 'Cannot open that folder.', places, drives });
    const dirs = [];
    for (const n of L.dirs) dirs.push({ name: n, path: toPath(k + '/' + n), tour: L.all.includes(k + '/' + n + '/tournament.json') });
    dirs.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
    const files = want.length ? L.files.filter(f => want.includes('*') || want.some(e => f.toLowerCase().endsWith(e))).map(f => ({ name: f, path: toPath(k + '/' + f) })) : [];
    const parent = k === 'disk' ? '' : toPath(k.split('/').slice(0, -1).join('/'));
    return json(200, { path: toPath(k), parent, tour: L.files.includes('tournament.json'), dirs, files, places, drives });
  }
  if (route === 'tm/addtour' && m === 'POST') {
    const o = await body(), p = toPath(toKey(o.path));
    if (!(await keys(toKey(p) + '/')).length) return json(404, { error: 'That folder does not exist.' });
    if (!(await getFile(toKey(p) + '/tournament.json'))) return json(400, { error: 'There is no tournament.json in that folder.' });
    const list = await tourList();
    if (list.some(x => x.toLowerCase() === p.toLowerCase())) return json(409, { error: 'That tournament is already in the list.' });
    list.push(p); await setKV('tours', list); return json(200, { ok: true, path: p });
  }
  if (route === 'tm/ovassets') {   // Overlays Asset bundles of one profile, kept in this browser (server.js writes a file)
    const p = q.get('profile') || ''; if (!/^[A-Za-z0-9 _.-]{1,80}$/.test(p)) return json(400, { error: 'Profile names use A–Z a–z 0–9 space _ . - only.' });
    if (m === 'GET') { const v = await getKV('ovassets:' + p, null); return json(200, v || { profile: p, bundles: null }); }
    if (m === 'PUT') { let o; try { o = await body(); } catch { return json(400, { error: 'Not valid JSON.' }); }
      if (!o || !Array.isArray(o.bundles)) return json(400, { error: 'bundles must be a list.' });
      await setKV('ovassets:' + p, { format: 'nrel-overlay-assets', version: 1, profile: p, saved: new Date().toISOString(), bundles: o.bundles }); return json(200, { ok: true, path: 'This browser' }); }
  }
  if (route === 'tm/detassets') return json(200, { root: null, profiles: [], groups: null });   // ROV Detect is a desktop program: the page keeps its sample bundles
  if (route === 'tm/detect') return json(404, { error: 'Detection Studio runs on the desktop only.' });
  if (route === 'tm/pick' || route === 'tm/reveal') return json(501, { error: 'Handled by the page in the web version.' });

  // ---- overlay projects (Overlay Studio, Player) ----
  if (route === 'tours') {
    const ks = (await keys('tours/')).filter(k => /^tours\/[^/]+\/project\.json$/.test(k));
    const list = []; for (const k of ks) { const f = await getFile(k); list.push({ id: k.split('/')[1], saved: true, modified: new Date(f.mtime).toISOString() }); }
    return json(200, { dir: ROOT, tours: list });
  }
  if (route === 'project' || route === 'program') {
    const k = projBase + '/' + route + '.json';
    if (m === 'PUT') { const t = await request.text(); try { JSON.parse(t); } catch { return json(400, { error: 'Not valid JSON.' }); } await putFile(k, new Blob([t], { type: TYPES.json })); return json(200, { ok: true, path: k }); }
    const f = await getFile(k); if (f) return fileResp(f);
    return json(404, { error: 'No ' + route + ' saved yet.' });
  }
  if (route === 'asset') {
    const p = String(q.get('path') || '').replace(/\\/g, '/').replace(/^(project|tours\/[^/]+)\//, '');
    if (!p || p.includes('..')) return json(400, { error: 'Bad path.' });
    const k = projBase + '/' + p;
    if (m === 'PUT') { await putFile(k, await request.blob()); return json(200, { ok: true, path: k }); }
    if (m === 'DELETE') { await delFile(k); return json(200, { ok: true }); }
  }
  if (route === 'onair' || route === 'onair/stream') return json(404, { error: 'An OBS Browser Source that follows the Match Controller needs the desktop version (server.js).' });
  if (route === 'snapshot') return json(404, { error: 'No live game data in the web version: Detection Studio runs on the desktop.' });
  if (route === 'ffmpeg') return json(200, { ok: false, path: '' });
  if (route === 'convert') return json(400, { error: 'Converting MOV needs the desktop version (start-studio.bat). Use a WebM video in the web version.' });
  return json(404, { error: 'Unknown API route.' });
}

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url), scope = new URL(self.registration.scope);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const rel = decodeURIComponent(url.pathname.slice(scope.pathname.length));
  if (rel.startsWith('api/')) { e.respondWith(api(rel, url, e.request).catch(err => json(500, { error: String(err && err.message || err) }))); return; }
  // pages and scripts: always ask the website whether there is a newer version (GitHub Pages lets browsers keep them 10 minutes)
  if (e.request.method === 'GET' && (e.request.mode === 'navigate' || /\.(html|js)$/.test(rel) || rel === '')) {
    e.respondWith(fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }).catch(() => fetch(e.request))); return;
  }
  // project/... and tours/...: what was saved in this browser wins over the copy on the website
  if ((rel.startsWith('project/') || rel.startsWith('tours/')) && e.request.method === 'GET') {
    e.respondWith(getFile(rel).then(f => f ? fileResp(f) : fetch(e.request)).catch(() => fetch(e.request)));
  }
});
