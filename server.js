// ROV Overlay Studio (web) bridge.
// Serves the studio page, reads the ROV Detect live snapshot, and saves the
// project and asset files to disk. player.html (the on-air renderer) can read the same files.
// Listens on 127.0.0.1 only. Start with start-studio.bat or: node server.js
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

const PORT = +(process.env.ROV_STUDIO_PORT || 5600);
const ROOT = __dirname;                                  // Studio UI prototype/engin-
const PACK = path.resolve(process.env.ROV_PACK || path.join(ROOT, '..', '..')); // 2 program pack
const DIST = path.join(ROOT, 'dist');                    // the pages, built by npm run build (React + Vite)
const PROJECT = path.join(ROOT, 'project');              // default project (no tour)
// One project folder per tournament: <TOURS>/<tour id>/project.json + assets/. Tournament Manager opens ?tour=<id>.
const TOURS = path.resolve(process.env.ROV_TOURS || path.join(ROOT, 'tours'));
const TOUR_ID = /^[A-Za-z0-9][A-Za-z0-9 _.-]{0,79}$/;
function tourDir(id) { if (!id) return PROJECT; if (!TOUR_ID.test(id) || /\.\.|[. ]$/.test(id)) throw new Error('Invalid tour id.'); return path.join(TOURS, id); }
// Path that the browser can load: project/... or tours/<id>/...
const webPath = file => (inside(TOURS, file) ? 'tours/' + path.relative(TOURS, file) : path.relative(ROOT, file)).split(path.sep).join('/');
const LOCAL = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
const DEFAULT_SNAPSHOT = path.join(LOCAL, 'ROVAnalyzer', 'Live', 'snapshot.json');
const IMG = /\.(png|jpe?g|webp|gif)$/i, VID = /\.(mp4|webm|mov)$/i;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.gif': 'image/gif', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime',
  '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff2': 'font/woff2' };

fs.mkdirSync(path.join(PROJECT, 'assets'), { recursive: true });
// FFmpeg: the portable copy that ships with Overlay Studio, then PATH.
const FFMPEG_DEFAULTS = [path.join(PACK, 'Overlays Studio', 'Overlays Studio', 'overlayapp', 'FFMPEG', 'bin', 'ffmpeg.exe'), path.join(ROOT, 'FFMPEG', 'bin', 'ffmpeg.exe')];
function findFfmpeg(custom) {
  if (custom && /^ffmpeg(\.exe)?$/i.test(path.basename(custom)) && fs.existsSync(custom)) return custom;
  return FFMPEG_DEFAULTS.find(f => fs.existsSync(f)) || null;
}
let converting = false;

const inside = (base, p) => { const r = path.relative(base, p); return r && !r.startsWith('..') && !path.isAbsolute(r); };
// Folders the studio may read from: the program pack, the user's Downloads, the project.
const readable = p => [PACK, path.join(os.homedir(), 'Downloads'), PROJECT, TOURS].some(b => p === b || inside(b, p));

function send(res, code, body, type = 'application/json; charset=utf-8', extra = {}) {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,PUT,POST,DELETE,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', ...extra });
  res.end(body);
}
const json = (res, code, obj) => send(res, code, JSON.stringify(obj));
function body(req, limit = 64 * 1024 * 1024) {
  return new Promise((ok, bad) => { const parts = []; let n = 0;
    req.on('data', c => { n += c.length; if (n > limit) { bad(new Error('Request too large')); req.destroy(); } else parts.push(c); });
    req.on('end', () => ok(Buffer.concat(parts))); req.on('error', bad); });
}
function writeAtomic(file, buf) { fs.mkdirSync(path.dirname(file), { recursive: true }); const tmp = file + '.tmp'; fs.writeFileSync(tmp, buf); fs.renameSync(tmp, file); }
function projectPath(rel, tour) { const base = tourDir(tour); const p = path.resolve(base, String(rel || '').replace(/^(project|tours[\\/][^\\/]+)[\\/]/, '')); if (!inside(base, p)) throw new Error('Path outside project'); return p; }
// Tournament folders that Tournament Manager knows about.
// Folders added with "Add existing" are kept for this session only: tournaments.json is not changed.
const EXTRA_TOURS = [];
const TOURS_HOME = path.join(os.homedir(), 'Documents', 'NREL Tournaments');
// Overlays Asset bundles, one file per Overlay Studio profile: <OV_ASSETS>/<profile>.json
const OV_ASSETS = path.resolve(process.env.ROV_OV_ASSETS || path.join(TOURS_HOME, 'Overlay assets'));
const ovAssetFile = p => /^[A-Za-z0-9 _.-]{1,80}$/.test(p || '') && !/^\.+$/.test(p) ? path.join(OV_ASSETS, p + '.json') : null;
function tmFolders() {
  let list = [];
  try { const j = JSON.parse(fs.readFileSync(path.join(LOCAL, 'NREL', 'tournaments.json'), 'utf8')); list = (j.tournaments || []).filter(p => typeof p === 'string' && path.isAbsolute(p)).map(p => path.resolve(p)); }
  catch {}
  for (const d of EXTRA_TOURS) if (!list.some(x => x.toLowerCase() === d.toLowerCase())) list.push(d);
  return list;
}
// Windows folder / file chooser (pick.ps1): opened in front of the browser; resolves '' when cancelled, null on failure.
// A new request closes a chooser that is still open, so a lost window can never block the next one.
let pickProc = null;
function pickPath(o) {
  if (pickProc) { try { pickProc.kill(); } catch {} pickProc = null; }
  return new Promise(ok => {
    const env = { ...process.env, PK_KIND: o.kind === 'file' ? 'file' : 'folder', PK_TITLE: String(o.title || '').slice(0, 200),
      PK_START: String(o.start || '').slice(0, 1000), PK_EXT: String(o.ext || '').replace(/[^.\w]/g, '').slice(0, 10) };
    const ps = spawn('powershell.exe', ['-NoProfile', '-STA', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'pick.ps1')], { env, windowsHide: true });
    pickProc = ps; let out = '', err = '';
    const limit = setTimeout(() => { try { ps.kill(); } catch {} }, 10 * 60 * 1000);
    ps.stdout.on('data', c => out += c); ps.stderr.on('data', c => err += c);
    ps.on('error', () => { clearTimeout(limit); if (pickProc === ps) pickProc = null; ok(null); });
    ps.on('close', code => { clearTimeout(limit); if (pickProc === ps) pickProc = null; if (err.trim() && !out.trim()) console.error('pick.ps1:', err.trim().slice(0, 400)); ok(code === 0 || out.trim() ? out.trim() : (err.trim() ? null : '')); });
  });
}
const underAny = (p, roots) => roots.some(r => { const a = path.resolve(r).toLowerCase(), b = path.resolve(p).toLowerCase(); return b === a || b.startsWith(a + path.sep); });
// ROV Detect's folder (the one with config/project.json and rovdetect.exe): ROV_DETECT, else the project Detection Studio last
// reported in detect_status.json, else rovdetect/ in the NREL Engine client folder. Its asset groups are the Detection asset page (4.6).
function detectRoot() {
  const ok = d => d && fs.existsSync(path.join(d, 'config', 'project.json'));
  if (process.env.ROV_DETECT) return ok(path.resolve(process.env.ROV_DETECT)) ? path.resolve(process.env.ROV_DETECT) : '';
  try { const st = JSON.parse(fs.readFileSync(path.join(LOCAL, 'NREL', 'control', 'detect_status.json'), 'utf8'));
    if (st.project && path.isAbsolute(st.project)) { const d = path.dirname(path.dirname(st.project)); if (ok(d)) return d; } } catch {}
  const it = heroFolders().item; return it && ok(path.dirname(it)) ? path.dirname(it) : '';
}
const DET_BACKED = new Set();   // profiles already copied to backup/ in this run
const DET_NOT_PROFILE = /^(roster|capture)\.json$/i;
const detProfiles = root => { try { return fs.readdirSync(path.join(root, 'config')).filter(f => /\.json$/i.test(f) && !DET_NOT_PROFILE.test(f)).sort((a, b) => (b === 'project.json') - (a === 'project.json') || a.localeCompare(b)); } catch { return []; } };
const detFile = (root, p) => p && /^[^\\/:*?"<>|]{1,120}\.json$/i.test(p) && !DET_NOT_PROFILE.test(p) ? path.join(root, 'config', p) : null;
// a group's folders are relative to config/ (e.g. ../refs/pick), or absolute
const detDirs = (root, g) => (g.dirs || []).map(d => path.resolve(path.join(root, 'config'), d));
const detStamp = () => new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
function detPics(root, g) {
  const out = [], seen = new Set();
  const walk = (abs, rel, deep) => { let es = []; try { es = fs.readdirSync(abs, { withFileTypes: true }); } catch { return; }
    for (const e of es.sort((a, b) => a.name.localeCompare(b.name))) {
      if (e.isDirectory()) { if (deep) walk(path.join(abs, e.name), rel + '/' + e.name, deep); continue; }
      if (!IMG.test(e.name)) continue; const f = path.join(abs, e.name); if (seen.has(f)) continue; seen.add(f);
      out.push({ file: f, folder: rel }); } };
  (g.dirs || []).forEach((d, i) => walk(detDirs(root, g)[i], d, !!g.recursive));
  return out;
}
// Hero and item picture folders in the program pack, and rovdetect's item pictures in the NREL Engine client folder.
function heroFolders() {
  const asset = path.join(PACK, 'ASSET');
  let client = '';
  for (const base of [path.dirname(PACK), PACK]) {
    try { for (const d of fs.readdirSync(base).filter(n => /^NREL-Engine-Client/i.test(n)).sort().reverse()) {
      for (const c of [path.join(base, d, d), path.join(base, d)]) if (fs.existsSync(path.join(c, 'rovdetect'))) { client = c; break; }
      if (client) break; } } catch {}
    if (client) break;
  }
  // no program pack here (a developer machine): use the pictures that ship with the repo in asset/, as the web version does
  if (!fs.existsSync(path.join(asset, 'Detection asset', 'Pick 45x45')) && fs.existsSync(path.join(ROOT, 'asset', 'pick'))) {
    const own = k => path.join(ROOT, 'asset', k); return { icon: own('icon'), card: own('card'), pick: own('pick'), ban: own('ban'), item: client ? path.join(client, 'rovdetect', 'Item') : own('item') }; }
  return { icon: path.join(asset, 'Overlay asset', 'ICON 300x300'), card: path.join(asset, 'Overlay asset', 'PICK 158.290'),
    pick: path.join(asset, 'Detection asset', 'Pick 45x45'), ban: path.join(asset, 'Detection asset', 'Ban 30x30'),
    item: client ? path.join(client, 'rovdetect', 'Item') : '' };
}
// On-air relay for output.html?remote=1 (an OBS Browser Source that stays in OBS): the Match Controller posts here the
// same messages it sends to the clean output window (cfg, take, clear, data, assets, snapshot = Test data); followers get them as server-sent
// events. A follower that connects late (OBS started after the game) first gets the latest state.
const ONAIR = { cfg: null, assets: null, data: null, snapshot: null, take: null }, FOLLOWERS = new Set(), ONAIR_TYPES = ['cfg', 'take', 'clear', 'data', 'assets', 'snapshot'];   // snapshot: Test data
let onairSeq = 0; const BOOT = Date.now().toString(36);   // a restart empties ONAIR; the Match Controller sees a new BOOT and sends it again
const sse = (r, m) => r.write(`id: ${++onairSeq}\ndata: ${JSON.stringify(m)}\n\n`);
setInterval(() => { for (const r of FOLLOWERS) r.write(': keep-alive\n\n'); }, 15000).unref();
// Only browser pages from this machine may write.
const localOrigin = req => { const o = req.headers.origin; return !o || /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(o); };

async function api(req, res, url) {
  const q = url.searchParams, route = url.pathname.slice(5), tour = q.get('tour') || '';
  if (req.method !== 'GET' && !localOrigin(req)) return json(res, 403, { error: 'Only pages on this computer can write.' });

  if (route === 'health') return json(res, 200, { ok: true, app: 'rov-overlay-studio-bridge', snapshot: DEFAULT_SNAPSHOT, project: PROJECT, tours: TOURS, pack: PACK });

  // Tournament Manager data, read only: the tournaments listed in %LOCALAPPDATA%\NREL\tournaments.json
  if (route === 'tm/tours' && req.method === 'GET') {
    const list = tmFolders().map((dir, i) => {
      const read = f => { try { return JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch { return null; } };
      let games = [];
      try { games = fs.readdirSync(path.join(dir, 'games')).filter(f => /\.json$/i.test(f)).map(f => { const g = read(path.join('games', f)); if (g) g._file = f; return g; }).filter(Boolean); } catch {}
      return { index: i, folder: dir, ok: fs.existsSync(path.join(dir, 'tournament.json')), tournament: read('tournament.json'), teams: read('teams.json') || [], series: read('series.json') || [], games };
    });
    return json(res, 200, { tours: list });
  }
  if (route === 'tm/file' && req.method === 'GET') {   // a logo or player picture inside a tournament folder
    const dir = tmFolders()[+q.get('t')]; if (!dir) return json(res, 404, { error: 'No such tournament.' });
    const file = path.resolve(dir, q.get('p') || ''); if (!inside(dir, file) || !IMG.test(file)) return json(res, 403, { error: 'Pictures inside the tournament folder only.' });
    try { return send(res, 200, fs.readFileSync(file), TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream'); } catch { return json(res, 404, { error: 'Picture not found.' }); }
  }
  if (route === 'tm/heroes' && req.method === 'GET') {  // hero and item names with their pictures
    const H = heroFolders(), list = d => { try { return fs.readdirSync(d).filter(f => IMG.test(f)); } catch { return []; } };
    const norm = s => s.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z]/g, '');
    const index = d => { const m = {}; for (const f of list(d)) m[norm(f)] = f; return m; };
    const icon = index(H.icon), pick = index(H.pick), card = index(H.card), ban = index(H.ban);
    const heroes = list(H.pick).map(f => f.replace(/\.[^.]+$/, '')).filter(n => !/^(blue|red|hero|none|ban)$/i.test(n))
      .map(n => { const k = norm(n); return { name: n, icon: icon[k] || '', pick: pick[k] || '', card: card[k] || '', ban: ban[k] || '' }; });
    const items = [];
    let cats = []; try { cats = fs.readdirSync(H.item, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name); } catch {}
    for (const cat of cats) {
      const files = list(path.join(H.item, cat)), seen = new Set();
      for (const f of files.sort((a, b) => /\.png$/i.test(b) - /\.png$/i.test(a))) {
        const name = f.replace(/\.[^.]+$/, '').replace(/_27s/g, "'s").replace(/_s_/g, "'s ").replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
        const key = norm(name); if (seen.has(key)) continue; seen.add(key);
        items.push({ name: name.charAt(0).toUpperCase() + name.slice(1), cat, file: cat + '/' + f });
      }
    }
    const exe = H.item ? path.join(path.dirname(H.item), 'target', 'release', 'rovdetect.exe') : '';
    return json(res, 200, { heroes, items, folders: H, detect: exe && fs.existsSync(exe) ? exe : '', toursHome: TOURS_HOME });
  }
  if (route === 'tm/media' && req.method === 'GET') { // a video clip chosen in Overlays asset (video files only)
    const file = path.resolve(String(q.get('p') || '')); if (!/\.(webm|mp4|mov|png|jpe?g|webp)$/i.test(file)) return json(res, 403, { error: 'Videos and pictures only.' });
    try { return send(res, 200, fs.readFileSync(file), TYPES[path.extname(file).toLowerCase()]); } catch { return json(res, 404, { error: 'Video not found.' }); }
  }
  if (route === 'tm/ls' && req.method === 'GET') {    // folders (and files with ext=) for the app's own chooser
    const home = os.homedir(), want = (q.get('ext') || '').toLowerCase().split(',').filter(Boolean);
    const places = [['Documents', path.join(home, 'Documents')], ['Desktop', path.join(home, 'Desktop')], ['Downloads', path.join(home, 'Downloads')],
      ['NREL Tournaments', TOURS_HOME], ['Program pack', path.dirname(PACK)], ['Home', home]].filter(([, d]) => fs.existsSync(d)).map(([name, p]) => ({ name, path: p }));
    const drives = []; for (const l of 'CDEFGHIJKLMNOPQRSTUVWXYZ') { try { if (fs.existsSync(l + ':\\')) drives.push({ name: l + ':', path: l + ':\\' }); } catch {} }
    const dir = q.get('path') ? path.resolve(q.get('path')) : (q.get('start') && fs.existsSync(q.get('start')) ? path.resolve(q.get('start')) : path.join(home, 'Documents'));
    let ents = []; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return json(res, 404, { error: 'Cannot open that folder.', places, drives }); }
    const hidden = n => n.startsWith('.') || n.startsWith('$') || /^(desktop\.ini|thumbs\.db|ntuser)/i.test(n);
    const dirs = ents.filter(d => { try { return d.isDirectory() && !hidden(d.name); } catch { return false; } }).map(d => { const fp = path.join(dir, d.name); let tour = false; try { tour = fs.existsSync(path.join(fp, 'tournament.json')); } catch {} return { name: d.name, path: fp, tour }; })
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));
    const files = want.length ? ents.filter(d => d.isFile() && want.includes(path.extname(d.name).toLowerCase())).map(d => ({ name: d.name, path: path.join(dir, d.name) })).sort((a, b) => a.name.localeCompare(b.name)) : [];
    const parent = path.dirname(dir) !== dir ? path.dirname(dir) : '';
    return json(res, 200, { path: dir, parent, tour: fs.existsSync(path.join(dir, 'tournament.json')), dirs, files, places, drives });
  }
  if (route === 'tm/pick' && req.method === 'POST') {   // open a Windows folder or file chooser
    let o = {}; try { o = JSON.parse((await body(req, 8192)).toString('utf8') || '{}'); } catch {}
    const got = await pickPath(o);
    if (got === null) return json(res, 500, { error: 'Could not open the Windows chooser.' });
    return json(res, 200, { path: got });
  }
  if (route === 'tm/reveal' && req.method === 'POST') { // show a tournament folder in File Explorer
    let o = {}; try { o = JSON.parse((await body(req, 8192)).toString('utf8') || '{}'); } catch {}
    const dir = path.resolve(String(o.path || ''));
    if (!o.path || !underAny(dir, [...tmFolders(), TOURS_HOME])) return json(res, 403, { error: 'Only tournament folders can be shown.' });
    if (!fs.existsSync(dir)) return json(res, 404, { error: 'This folder does not exist on disk yet.' });
    spawn('explorer.exe', [dir], { detached: true, stdio: 'ignore' }).unref();
    return json(res, 200, { ok: true });
  }
  if (route === 'tm/addtour' && req.method === 'POST') { // add an existing tournament folder to the list (this session)
    let o = {}; try { o = JSON.parse((await body(req, 8192)).toString('utf8') || '{}'); } catch {}
    const dir = path.resolve(String(o.path || ''));
    if (!o.path || !fs.existsSync(dir)) return json(res, 404, { error: 'That folder does not exist.' });
    if (!fs.existsSync(path.join(dir, 'tournament.json'))) return json(res, 400, { error: 'There is no tournament.json in that folder.' });
    if (tmFolders().some(x => x.toLowerCase() === dir.toLowerCase())) return json(res, 409, { error: 'That tournament is already in the list.' });
    EXTRA_TOURS.push(dir); return json(res, 200, { ok: true, path: dir });
  }
  if (route === 'tm/pic' && req.method === 'GET') {     // one hero or item picture: kind = icon | pick | card | ban | item
    const dir = heroFolders()[q.get('kind')]; if (!dir) return json(res, 404, { error: 'Unknown picture kind.' });
    const file = path.resolve(dir, q.get('f') || ''); if (!inside(dir, file) || !IMG.test(file)) return json(res, 403, { error: 'Pictures only.' });
    try { return send(res, 200, fs.readFileSync(file), TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', { 'Cache-Control': 'max-age=3600' }); } catch { return json(res, 404, { error: 'Picture not found.' }); }
  }
  if (route === 'tm/ovassets') {   // Overlays Asset bundles of one profile: GET → {format, version, profile, bundles} ({bundles: null} = never saved) · PUT saves it
    const file = ovAssetFile(q.get('profile')); if (!file) return json(res, 400, { error: 'Profile names use A–Z a–z 0–9 space _ . - only.' });
    if (req.method === 'GET') { if (!fs.existsSync(file)) return json(res, 200, { profile: q.get('profile'), bundles: null }); try { return send(res, 200, fs.readFileSync(file)); } catch (e) { return json(res, 500, { error: 'Could not read ' + file + ': ' + e.message }); } }
    if (req.method === 'PUT') {
      let o; try { o = JSON.parse((await body(req, 64 * 1024 * 1024)).toString('utf8')); } catch { return json(res, 400, { error: 'Not valid JSON.' }); }
      if (!o || !Array.isArray(o.bundles)) return json(res, 400, { error: 'bundles must be a list.' });
      try { writeAtomic(file, Buffer.from(JSON.stringify({ format: 'nrel-overlay-assets', version: 1, profile: q.get('profile'), saved: new Date().toISOString(), bundles: o.bundles }, null, 1))); }
      catch (e) { return json(res, 500, { error: 'Could not write ' + file + ': ' + e.message }); }
      return json(res, 200, { ok: true, path: file });
    }
  }
  if (route === 'tm/detassets') {   // Detection asset = ROV Detect's asset groups (config/<profile>): GET reads them with their pictures · PUT saves the groups
    const root = detectRoot(); if (!root) return json(res, 200, { root: null, profiles: [], groups: null });
    const profiles = detProfiles(root), prof = q.get('profile') && profiles.includes(q.get('profile')) ? q.get('profile') : profiles[0], file = detFile(root, prof);
    let pj; try { pj = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return json(res, 500, { error: 'Could not read ' + file + ': ' + e.message }); }
    if (req.method === 'GET') return json(res, 200, { root, profile: prof, profiles, groups: (pj.asset_groups || []).map(g => ({ ...g, pics: detPics(root, g) })) });
    if (req.method === 'PUT') {
      let o; try { o = JSON.parse((await body(req, 4 * 1024 * 1024)).toString('utf8')); } catch { return json(res, 400, { error: 'Not valid JSON.' }); }
      if (!Array.isArray(o?.groups)) return json(res, 400, { error: 'groups must be a list.' });
      const ids = o.groups.map(g => String(g.id || '')); if (ids.some(i => !/^[A-Za-z0-9_-]{1,40}$/.test(i))) return json(res, 400, { error: 'A bundle ID uses A–Z a–z 0–9 _ - only.' });
      if (new Set(ids).size !== ids.length) return json(res, 400, { error: 'Two bundles have the same ID.' });
      const KEEP = ['id', 'name', 'kind', 'dirs', 'recursive', 'capture_dir', 'size', 'empty_names'];
      pj.asset_groups = o.groups.map(g => { const old = (pj.asset_groups || []).find(x => x.id === g.id) || {}, n = { ...old };
        for (const k of KEEP) if (g[k] !== undefined) n[k] = g[k];
        n.kind = n.kind === 'glyphs' ? 'glyphs' : 'image'; n.size = Math.max(4, Math.min(512, parseInt(n.size, 10) || 32));
        n.dirs = (n.dirs || []).map(String); n.empty_names = (n.empty_names || []).map(String); n.recursive = !!n.recursive; n.capture_dir = n.capture_dir || '../refs/' + n.id; return n; });
      try { if (!DET_BACKED.has(file)) { DET_BACKED.add(file); const bk = path.join(root, 'backup', detStamp(), 'config'); fs.mkdirSync(bk, { recursive: true }); fs.copyFileSync(file, path.join(bk, prof)); }   // the file as it was before this run's first change
        writeAtomic(file, Buffer.from(JSON.stringify(pj, null, 2))); } catch (e) { return json(res, 500, { error: 'Could not write ' + file + ': ' + e.message }); }
      return json(res, 200, { ok: true, path: file });
    }
  }
  if (route === 'tm/detpic') {   // one picture of a Detection asset group: GET ?profile&group&f (shows it) · POST {name, data} adds one to the group's capture folder · DELETE ?f moves it to backup/
    const root = detectRoot(); if (!root) return json(res, 404, { error: 'ROV Detect was not found.' });
    const profiles = detProfiles(root), prof = profiles.includes(q.get('profile')) ? q.get('profile') : profiles[0];
    let g; try { g = (JSON.parse(fs.readFileSync(detFile(root, prof), 'utf8')).asset_groups || []).find(x => x.id === q.get('group')); } catch {}
    if (!g) return json(res, 404, { error: 'No such bundle. Save the bundle first.' });
    const dirs = [...detDirs(root, g), path.resolve(path.join(root, 'config'), g.capture_dir || '../refs/' + g.id)];
    if (req.method === 'POST') {
      let o; try { o = JSON.parse((await body(req, 16 * 1024 * 1024)).toString('utf8')); } catch { return json(res, 400, { error: 'Not valid JSON.' }); }
      const m = /^data:image\/(png|jpe?g|webp);base64,(.+)$/.exec(String(o.data || '')), name = String(o.name || '').trim().replace(/[\\/:*?"<>|]/g, '_');
      if (!m || !name) return json(res, 400, { error: 'A name and a PNG, JPG or WebP picture are needed.' });
      const to = path.join(dirs[dirs.length - 1], name + '.' + m[1].replace('jpeg', 'jpg'));
      if (fs.existsSync(to)) return json(res, 409, { error: `${path.basename(to)} is already in the bundle.` });
      try { writeAtomic(to, Buffer.from(m[2], 'base64')); } catch (e) { return json(res, 500, { error: 'Could not write ' + to + ': ' + e.message }); }
      return json(res, 200, { ok: true, file: to });
    }
    const f = path.resolve(String(q.get('f') || '')); if (!IMG.test(f) || !underAny(f, dirs)) return json(res, 403, { error: 'Pictures of this bundle only.' });
    if (req.method === 'GET') { try { return send(res, 200, fs.readFileSync(f), TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream', { 'Cache-Control': 'max-age=60' }); } catch { return json(res, 404, { error: 'Picture not found.' }); } }
    if (req.method === 'DELETE') {
      try { const to = path.join(root, 'backup', detStamp(), 'deleted', inside(root, f) ? path.relative(root, f) : path.basename(f));
        fs.mkdirSync(path.dirname(to), { recursive: true }); fs.renameSync(f, to); return json(res, 200, { ok: true, backup: to }); }
      catch (e) { return json(res, 500, { error: 'Could not delete: ' + e.message }); }
    }
  }
  if (route === 'tm/detect' && req.method === 'GET') {  // Detection Studio status (scenes, profile)
    try { return send(res, 200, fs.readFileSync(path.join(LOCAL, 'NREL', 'control', 'detect_status.json'))); } catch { return json(res, 404, { error: 'Detection Studio has not run yet.' }); }
  }

  if (route === 'tours') {              // tour projects on disk
    let list = [];
    try { list = fs.readdirSync(TOURS, { withFileTypes: true }).filter(d => d.isDirectory() && TOUR_ID.test(d.name)).map(d => {
      const f = path.join(TOURS, d.name, 'project.json'); let st = null; try { st = fs.statSync(f); } catch {}
      return { id: d.name, saved: !!st, modified: st ? st.mtime.toISOString() : null }; }); } catch {}
    return json(res, 200, { dir: TOURS, tours: list });
  }

  if (route === 'onair/stream' && req.method === 'GET') {   // output.html?remote=1 follows the Match Controller
    res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'Access-Control-Allow-Origin': '*' });
    res.write('retry: 1000\n\n');
    for (const k of ['cfg', 'assets', 'data', 'snapshot']) if (ONAIR[k]) sse(res, ONAIR[k]);
    if (ONAIR.take) sse(res, { ...ONAIR.take, kind: 'cut' });   // what is on air now, without replaying its transition
    FOLLOWERS.add(res); req.on('close', () => FOLLOWERS.delete(res)); return;
  }
  if (route === 'onair') {
    if (req.method === 'GET') return json(res, 200, { boot: BOOT, followers: FOLLOWERS.size, onAir: !!ONAIR.take, page: ONAIR.take ? ONAIR.take.page : null });
    if (req.method === 'POST') { const m = JSON.parse((await body(req)).toString('utf8') || '{}');
      if (!m || !ONAIR_TYPES.includes(m.type)) return json(res, 400, { error: 'Unknown on-air message.' });
      if (m.type === 'clear') ONAIR.take = null; else ONAIR[m.type] = m;
      for (const r of FOLLOWERS) sse(r, m);
      return json(res, 200, { ok: true, followers: FOLLOWERS.size }); }
  }

  if (route === 'snapshot') {           // ROV Detect live file (or a chosen path)
    const file = q.get('path') ? path.resolve(q.get('path')) : DEFAULT_SNAPSHOT;
    if (q.get('path') && !/\.json$/i.test(file)) return json(res, 400, { error: 'Snapshot must be a .json file.' });
    try { const st = fs.statSync(file); const txt = fs.readFileSync(file, 'utf8');
      return send(res, 200, txt, 'application/json; charset=utf-8', { 'X-Mtime': String(st.mtimeMs), 'Access-Control-Expose-Headers': 'X-Mtime' });
    } catch { return json(res, 404, { error: 'Snapshot not found: ' + file }); }
  }

  if (route === 'project' || route === 'program') {
    const file = path.join(tourDir(tour), route + '.json');
    if (req.method === 'GET') { try { return send(res, 200, fs.readFileSync(file)); } catch { return json(res, 404, { error: 'No ' + route + ' saved yet.' }); } }
    if (req.method === 'PUT') { const b = await body(req); JSON.parse(b.toString('utf8')); writeAtomic(file, b); return json(res, 200, { ok: true, path: file }); }
  }

  if (route === 'asset') {              // project/assets/... files
    const file = projectPath(q.get('path'), tour);
    if (req.method === 'PUT') { writeAtomic(file, await body(req)); return json(res, 200, { ok: true, path: webPath(file) }); }
    if (req.method === 'DELETE') { try { fs.unlinkSync(file); } catch {} return json(res, 200, { ok: true }); }
  }

  if (route === 'folder') {             // list images/videos in a folder on disk
    const dir = path.resolve(PACK, q.get('dir') || '');
    if (!readable(dir)) return json(res, 403, { error: 'Folder must be inside the program pack or Downloads.' });
    try { const files = fs.readdirSync(dir, { withFileTypes: true }).filter(d => d.isFile() && (IMG.test(d.name) || VID.test(d.name))).map(d => d.name);
      return json(res, 200, { dir, files });
    } catch (e) { return json(res, 404, { error: 'Cannot read folder: ' + e.message }); }
  }

  if (route === 'import-folder' && req.method === 'POST') {   // copy a folder's pictures into the project
    const { dir, dest, replace } = JSON.parse((await body(req)).toString('utf8'));
    const src = path.resolve(PACK, dir || '');
    if (!readable(src)) return json(res, 403, { error: 'Folder must be inside the program pack or Downloads.' });
    const out = projectPath(dest, tour); fs.mkdirSync(out, { recursive: true });
    const done = [];
    for (const name of fs.readdirSync(src)) {
      if (!IMG.test(name) && !VID.test(name)) continue;
      const from = path.join(src, name); if (!fs.statSync(from).isFile()) continue;
      let to = path.join(out, name);
      if (!replace && fs.existsSync(to)) { const ext = path.extname(name), base = path.basename(name, ext); let i = 2; while (fs.existsSync(to = path.join(out, `${base} (${i})${ext}`))) i++; }
      fs.copyFileSync(from, to);
      done.push({ name, path: webPath(to) });
    }
    return json(res, 200, { ok: true, files: done });
  }
  if (route === 'ffmpeg') { const f = findFfmpeg(q.get('path')); return json(res, 200, { ok: !!f, path: f || '' }); }

  if (route === 'convert' && req.method === 'POST') {  // MOV -> VP8 WebM with alpha (same settings as Overlay Studio)
    const { src, ffmpeg } = JSON.parse((await body(req)).toString('utf8'));
    const input = projectPath(src, tour);
    if (!fs.existsSync(input)) return json(res, 404, { error: 'MOV file missing' });
    const exe = findFfmpeg(ffmpeg);
    if (!exe) return json(res, 400, { error: 'FFmpeg not found. Place it in Overlays Studio/Overlays Studio/overlayapp/FFMPEG/bin or select ffmpeg.exe in Output / Help.' });
    if (converting) return json(res, 409, { error: 'Wait for the current conversion to finish.' });
    const outDir = path.join(tourDir(tour), 'assets', 'media', 'converted'); fs.mkdirSync(outDir, { recursive: true });
    const base = path.basename(input, path.extname(input)); let out = path.join(outDir, base + '.webm'); let i = 2;
    while (fs.existsSync(out)) out = path.join(outDir, `${base} (${i++}).webm`);
    converting = true; let err = '';
    const p = spawn(exe, ['-y', '-i', input, '-map', '0:v:0', '-an', '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2:0:0:color=black@0,format=yuva420p',
      '-c:v', 'libvpx', '-pix_fmt', 'yuva420p', '-auto-alt-ref', '0', '-crf', '10', '-b:v', '4M', '-deadline', 'good', '-cpu-used', '2', out], { windowsHide: true });
    p.stderr.on('data', d => { err = (err + d).slice(-2000); });
    const code = await new Promise(ok => { p.on('close', ok); p.on('error', e => { err = e.message; ok(-1); }); });
    converting = false;
    if (code !== 0 || !fs.existsSync(out) || !fs.statSync(out).size) return json(res, 500, { error: 'FFmpeg failed: ' + (err.trim().split('\n').pop() || 'Converter produced no video.') });
    return json(res, 200, { ok: true, path: webPath(out) });
  }
  return json(res, 404, { error: 'Unknown API route.' });
}

function serveStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/') rel = '/index.html'; // index.html = Tournament Manager; Overlay Studio is studio.html and opens from inside it
  if (rel === '/output' || rel === '/player') rel = '/player.html';
  let file;
  if (/^\/tours\//.test(rel)) { file = path.resolve(TOURS, '.' + rel.slice(6)); if (!inside(TOURS, file)) return send(res, 403, 'Forbidden', 'text/plain'); }
  else if (/^\/(asset|project)\//.test(rel)) { file = path.resolve(ROOT, '.' + rel); if (!inside(ROOT, file)) return send(res, 403, 'Forbidden', 'text/plain'); }
  else { // the built pages; the source .html files in the repo folder need npm run build first
    if (!fs.existsSync(path.join(DIST, 'index.html'))) return send(res, 503, 'The pages are not built yet. Run: npm install && npm run build', 'text/plain; charset=utf-8');
    file = path.resolve(DIST, '.' + rel); if (!inside(DIST, file)) return send(res, 403, 'Forbidden', 'text/plain'); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, 'Not found', 'text/plain');
    const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const range = req.headers.range;   // video seeking
    if (range && /^video\//.test(type)) {
      const m = /bytes=(\d*)-(\d*)/.exec(range); const start = +m[1] || 0, end = m[2] ? +m[2] : st.size - 1;
      res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1, 'Access-Control-Allow-Origin': '*' });
      return fs.createReadStream(file, { start, end }).pipe(res);
    }
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Cache-Control': 'no-cache', 'Access-Control-Allow-Origin': '*', 'Accept-Ranges': 'bytes' });
    fs.createReadStream(file).pipe(res);
  });
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
  if (req.method === 'OPTIONS') return send(res, 204, '');
  try { if (url.pathname.startsWith('/api/')) return await api(req, res, url); serveStatic(req, res, url); }
  catch (e) { json(res, 500, { error: e.message }); }
}).listen(PORT, '127.0.0.1', () => {
  console.log(`ROV Overlay Studio: http://127.0.0.1:${PORT}/`);
  console.log(`Player (for the main system): http://127.0.0.1:${PORT}/player.html?data=/api/snapshot`);
  console.log(`OBS Browser Source (follows the Match Controller): http://127.0.0.1:${PORT}/output.html?remote=1`);
  console.log(`Reading ROV Detect live file: ${DEFAULT_SNAPSHOT}`);
  console.log(`Tour projects: ${TOURS}  (open http://127.0.0.1:${PORT}/?tour=<id>)`);
});
