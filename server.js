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
// Only browser pages from this machine may write.
const localOrigin = req => { const o = req.headers.origin; return !o || /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(o); };

async function api(req, res, url) {
  const q = url.searchParams, route = url.pathname.slice(5), tour = q.get('tour') || '';
  if (req.method !== 'GET' && !localOrigin(req)) return json(res, 403, { error: 'Only pages on this computer can write.' });

  if (route === 'health') return json(res, 200, { ok: true, app: 'rov-overlay-studio-bridge', snapshot: DEFAULT_SNAPSHOT, project: PROJECT, tours: TOURS, pack: PACK });

  if (route === 'tours') {              // tour projects on disk
    let list = [];
    try { list = fs.readdirSync(TOURS, { withFileTypes: true }).filter(d => d.isDirectory() && TOUR_ID.test(d.name)).map(d => {
      const f = path.join(TOURS, d.name, 'project.json'); let st = null; try { st = fs.statSync(f); } catch {}
      return { id: d.name, saved: !!st, modified: st ? st.mtime.toISOString() : null }; }); } catch {}
    return json(res, 200, { dir: TOURS, tours: list });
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
  if (rel === '/') rel = '/index.html';
  if (rel === '/output' || rel === '/player') rel = '/player.html';
  let file;
  if (/^\/tours\//.test(rel)) { file = path.resolve(TOURS, '.' + rel.slice(6)); if (!inside(TOURS, file)) return send(res, 403, 'Forbidden', 'text/plain'); }
  else { file = path.resolve(ROOT, '.' + rel); if (!(file === ROOT || inside(ROOT, file))) return send(res, 403, 'Forbidden', 'text/plain'); }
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
  console.log(`Reading ROV Detect live file: ${DEFAULT_SNAPSHOT}`);
  console.log(`Tour projects: ${TOURS}  (open http://127.0.0.1:${PORT}/?tour=<id>)`);
});
