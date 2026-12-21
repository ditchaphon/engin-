// Tournament Manager + Match Controller: the page code from before the move to React (it was the <script> of index.html).
// React (App.tsx) draws the shell; render() below draws the pages that are not React components yet (see pages/).
// Not type-checked yet. Convert one PAGES.* function at a time into pages/*.tsx and list it in pages/index.ts.
import { S, bump, lib } from './store';
import { PARENT, hue, todayISO, niceDate, plural, daysBetween, tourStatus, initials, tourInitials } from './util';
import { isReactPage } from './pages';

/* =================================================================== data */
const ROLES = ['top','jungle','mid','bot','support'];
const roleL = r => ({ top:'Top', jungle:'Jungle', mid:'Mid', bot:'Bot', support:'Support' })[r] || r || '–';
const roleOpts = sel => ROLES.map(r => `<option value="${r}" ${r === sel ? 'selected' : ''}>${roleL(r)}</option>`).join('');
let HEROES = [], ITEMS = [];            // filled from the hero and item picture folders
const HERO_PIC = {}, ITEM_PIC = {};       // normalised name -> picture files
const normName = s => String(s || '').toLowerCase().replace(/[^a-z]/g, '');   // hero / item / clip names (asset files)
// player in-game names: keep letters of every script (Thai with its vowel and tone marks), and digits; ignore case, spaces and symbols
const ignKey = s => String(s || '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '');
// STATIC_PICS: the website's own copy in asset/ (web version, when api/ is not answering)
let STATIC_PICS = false;
const picUrl = (kind, f) => !f ? '' : STATIC_PICS ? `asset/${kind}/${f.split('/').map(encodeURIComponent).join('/')}` : `api/tm/pic?kind=${kind}&f=${encodeURIComponent(f)}`;
const SPELLS = ['Flicker','Punish','Execute','Heal','Purify','Sprint','Daze','Roar'];
const ENCH = ['Wisdom','Fury','Guardian','Swift','Arcane','Hunter'];
let DET_PROFILES = ['project.json'];
const OV_PROFILES = ['Default','ROV ALL STAR 2026','NREL League'];
const OV_DEFAULT = ['Draft pick','In-game','Summary','Player stat','Player Key'];
let DET_SCENES = ['Ban / Pick','Gameplay (Battle Stats)','Summary'], DET_SCENE_IDS = ['banpick','gameplay','summary'];

let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pickN = (arr, n) => { const a = arr.slice(), out = []; while (out.length < n && a.length) out.push(a.splice(Math.floor(rnd() * a.length), 1)[0]); return out; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));

function makeTeam(tag, color, names){ return { tag, id: tag, color, logo:'', removed:false, members: names.map((ign, i) => ({ ign, name:'', role: ROLES[i], photo:'' })) }; }
function newDb(){ return { teams:[], series:[], games:[], gid:0 }; }

/* =================================================================== helpers */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const D = () => S.tour.db;
const team = (t, db = D()) => db.teams.find(x => x.tag === t);
const ser = id => D().series.find(x => x.id === id);
const gamesOf = sid => D().games.filter(g => g.sid === sid).sort((a,b) => a.n - b.n);
const playedOf = sid => gamesOf(sid).filter(g => g.win);
const nextN = sid => playedOf(sid).length + 1;
const gameLabel = g => g.win ? `Game ${g.n}` : 'Unfinished';
const score = s => { const g = gamesOf(s.id); return [g.filter(x => x.win === s.a).length, g.filter(x => x.win === s.b).length]; };
const finished = s => { const [a,b] = score(s), w = Math.ceil(s.bo/2); return a >= w || b >= w; };
const mmss = t => String(Math.floor(t/60)).padStart(2,'0') + ':' + String(t%60).padStart(2,'0');
const dmy = d => d ? d.split('-').reverse().join('/') : '';
const hc = (name, cls = '', kind = 'icon') => { if (!name) return `<span class="hc none ${cls}" title="none"></span>`; const h = HERO_PIC[normName(name)], f = h && (h[kind] || h.icon || h.pick);
  return f ? `<span class="hc pic ${cls}" style="background-image:url('${picUrl(f === h[kind] ? kind : h.icon ? 'icon' : 'pick', f)}')" title="${esc(name)}"></span>`
           : `<span class="hc ${cls}" style="background:hsl(${hue(name)} 45% 38%)" title="${esc(name)}">${esc(name.replace(/[^A-Za-z]/g,'').slice(0,3))}</span>`; };
const itm = n => { if (!n) return ''; const it = ITEM_PIC[normName(n)]; return it ? `<span class="item pic" style="background-image:url('${picUrl('item', it.file)}')" title="${esc(n)}"></span>` : `<span class="item" title="${esc(n)}">${esc(n.split(' ').map(w => w[0]).join('').slice(0,3))}</span>`; };
const tOpts = (tags, sel) => tags.map(t => { const n = team(t)?.name; return `<option value="${esc(t)}" ${t === sel ? 'selected' : ''}>${esc(t)}${n && n !== t ? ' · ' + esc(n) : ''}</option>`; }).join('');
const opts = (list, sel, blank) => (blank !== undefined ? `<option value="">${esc(blank)}</option>` : '') + list.map(x => `<option ${x === sel ? 'selected' : ''}>${esc(x)}</option>`).join('');
function ini(tag, size = 64){ const t = S.tour && team(tag); const st = `width:${size}px;height:${size}px;font-size:${Math.round(size*.36)}px;background-color:${t?.color || '#444'};${t?.logo ? `background-image:url(${t.logo})` : ''}`; return `<div class="ini" style="${st}">${t?.logo ? '' : esc(tag.slice(0,2))}</div>`; }
function toast(m){ const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2000); }
function flashSaved(){ const s = $('#sv'); if (!s) return; s.classList.add('show'); clearTimeout(flashSaved.t); flashSaved.t = setTimeout(() => s.classList.remove('show'), 1400); }
function download(name, text){ const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type:'text/csv' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
const csv = rows => rows.map(r => r.map(c => /[",\n]/.test(String(c)) ? `"${String(c).replace(/"/g,'""')}"` : c).join(',')).join('\n');

/* modal, confirm, popover */
function modal(html, wire){ $('#modal').classList.remove('wide', 'cropw'); $('#modal').innerHTML = html; $('#scrim').classList.add('show'); wire && wire(); }
function closeModal(){ $('#scrim').classList.remove('show'); }
$('#scrim').onclick = e => { if (e.target.id === 'scrim') closeModal(); };
addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); closePop(); } });
function confirmBox(title, text, okLabel, onOk, danger = true){
  modal(`<h2>${esc(title)}</h2><p>${text}</p><div class="mfoot"><button class="btn ghost" id="cNo">Cancel</button><button class="btn ${danger ? 'live' : 'pri'}" id="cOk">${esc(okLabel)}</button></div>`,
    () => { $('#cNo').onclick = closeModal; $('#cOk').onclick = () => { closeModal(); onOk(); }; });
}
let popEl = null;
function closePop(){ if (popEl?._anchor) popEl._anchor.setAttribute('aria-expanded', 'false'); popEl?.remove(); popEl = null; }
const POPI = {
  open:'<path d="M3 3h6v1.5H4.5v7h7V9H13v4H3z"/><path d="M9 2h5v5h-1.5V4.6L7.8 9.3 6.7 8.2l4.7-4.7H9z"/>',
  edit:'<path d="M11.3 1.7 14.3 4.7 5.5 13.5H2.5v-3z"/>',
  folder:'<path d="M1 3h5l1.5 1.5H15V13H1z"/>',
  trash:'<path d="M5.5 1h5l.5 1.5H14V4H2V2.5h3zM3 5h10l-.8 10H3.8z"/>',
  add:'<path d="M2 3h5l1.5 1.5H14V13H2z" opacity=".55"/><path d="M7.3 6.5h1.4v1.8h1.8v1.4H8.7v1.8H7.3V9.7H5.5V8.3h1.8z"/>',
};
function pop(anchor, items, o = {}){
  closePop(); const r = anchor.getBoundingClientRect();
  popEl = document.createElement('div'); popEl.className = 'pop'; popEl.setAttribute('role', 'menu');
  popEl.innerHTML = items.map((it, i) => `${it.sep ? '<hr>' : ''}<button role="menuitem" data-i="${i}" class="${it.danger ? 'dng' : ''}">${it.icon ? `<svg viewBox="0 0 16 16" fill="currentColor">${POPI[it.icon] || ''}</svg>` : ''}<span>${esc(it.label)}${it.hint ? `<small>${esc(it.hint)}</small>` : ''}</span></button>`).join('');
  document.body.appendChild(popEl);
  const w = popEl.offsetWidth, h = popEl.offsetHeight;
  popEl.style.left = Math.max(8, o.right || r.left + w > innerWidth - 8 ? r.right - w : r.left) + 'px';
  popEl.style.top = (r.bottom + 6 + h > innerHeight ? r.top - h - 6 : r.bottom + 6) + 'px';
  anchor.setAttribute('aria-expanded', 'true'); popEl._anchor = anchor;
  const btns = [...popEl.querySelectorAll('button')];
  btns.forEach(b => b.onclick = e => { e.stopPropagation(); const it = items[+b.dataset.i]; closePop(); it.run(); });
  popEl.onkeydown = e => { const k = btns.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); btns[(k + 1) % btns.length].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); btns[(k - 1 + btns.length) % btns.length].focus(); }
    else if (e.key === 'Escape') { closePop(); anchor.focus(); } };
  if (o.focus) btns[0]?.focus();
}
addEventListener('click', e => { if (popEl && !popEl.contains(e.target) && !e.target.closest('.more')) closePop(); });
// member photo: pick a file, then frame the face; saved as a square 600 × 600 picture
const PHOTO_PX = 600, PHOTO_HINT = 'Square picture, 600 × 600 px or larger, face in the middle';
function cropPhoto(src, name, cb){
  const img = new Image(); img.onload = () => {
    const W = img.naturalWidth, H = img.naturalHeight, V = 280, base = V / Math.min(W, H); let z = 1, x = 0, y = 0;
    // start on the top part of a tall picture (faces are usually there), centred across
    const clamp = () => { const s = base * z; x = Math.min(0, Math.max(V - W * s, x)); y = Math.min(0, Math.max(V - H * s, y)); };
    x = (V - W * base) / 2; y = H > W ? -(H * base - V) * .15 : (V - H * base) / 2; clamp();
    const small = Math.min(W, H) < 512;
    modal(`<h2>Frame the photo</h2><div class="crop"><div class="cropv" id="cpV"><img id="cpI" src="${src}" alt=""></div>
      <div class="crops"><span class="sub">Drag the picture so the face sits in the circle. Use the slider or the mouse wheel to zoom.</span>
        <label>Zoom<input type="range" id="cpZ" min="1" max="4" step="0.01" value="1"></label>
        <div class="cropm"><span id="cpP"></span><span class="sub">How it looks on the team card</span></div>
        <span class="sub">${esc(name || '')} · ${W} × ${H} px</span>${small ? `<span class="warn">This picture is small (under 512 px), so it may look blurry. ${PHOTO_HINT}.</span>` : `<span class="sub">Saved as ${PHOTO_PX} × ${PHOTO_PX} px.</span>`}</div></div>
      <div class="mfoot"><button class="btn ghost" id="cpAgain">Choose another…</button><span style="flex:1"></span><button class="btn ghost" onclick="closeModal()">Cancel</button><button class="btn pri" id="cpOk">Use photo</button></div>`, () => {
      $('#modal').classList.add('cropw'); const v = $('#cpV'), im = $('#cpI'), zr = $('#cpZ'), pv = $('#cpP');
      const out = () => { const c = document.createElement('canvas'), k = PHOTO_PX / V, s = base * z; c.width = c.height = PHOTO_PX; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
        g.drawImage(img, -x / s, -y / s, V / s, V / s, 0, 0, PHOTO_PX, PHOTO_PX); return c.toDataURL(/png|webp/i.test(name || '') ? 'image/png' : 'image/jpeg', .9); };
      const show = () => { clamp(); const s = base * z; im.style.width = W * s + 'px'; im.style.height = H * s + 'px'; im.style.transform = `translate(${x}px,${y}px)`;
        const sz = 48 * W * s / V; pv.style.backgroundSize = `${sz}px ${48 * H * s / V}px`; pv.style.backgroundPosition = `${48 * x / V}px ${48 * y / V}px`; pv.style.backgroundImage = `url(${src})`; };
      const zoomAt = (nz, cx = V / 2, cy = V / 2) => { nz = Math.min(4, Math.max(1, nz)); const r = nz / z; x = cx - (cx - x) * r; y = cy - (cy - y) * r; z = nz; zr.value = z; show(); };
      zr.oninput = () => zoomAt(+zr.value);
      v.onwheel = e => { e.preventDefault(); const b = v.getBoundingClientRect(); zoomAt(z * (e.deltaY < 0 ? 1.08 : 1 / 1.08), e.clientX - b.left, e.clientY - b.top); };
      v.onpointerdown = e => { v.setPointerCapture(e.pointerId); v.classList.add('drag'); const sx = e.clientX - x, sy = e.clientY - y;
        v.onpointermove = m => { x = m.clientX - sx; y = m.clientY - sy; show(); };
        v.onpointerup = v.onpointercancel = () => { v.onpointermove = null; v.classList.remove('drag'); }; };
      $('#cpAgain').onclick = () => pickImage((u, n) => cropPhoto(u, n, cb));
      $('#cpOk').onclick = () => { const u = out(); closeModal(); cb(u); };
      show(); $('#cpOk').focus(); });
  }; img.onerror = () => toast(`Could not open ${name || 'that picture'}`); img.src = src; }
function pickImage(cb){ const f = $('#filePick'); f.value = ''; f.onchange = () => { const file = f.files[0]; if (!file) return; const r = new FileReader(); r.onload = () => cb(r.result, file.name); r.readAsDataURL(file); }; f.click(); }

/* =================================================================== navigation */
function go(p, detail){
  if (teamDirty() && !(p === 'teamdetail' && (detail === undefined || detail === S.detail))) return confirmBox('Leave without saving?', `${S.tdraft.isNew ? `The new team <b>${esc(S.tdraft.t.name || '')}</b> is not created yet.` : `Your changes to <b>${esc(S.tdraft.t.name || S.tdraft.t.tag)}</b> are not saved.`}`, S.tdraft.isNew ? 'Discard team' : 'Discard changes', () => { S.tdraft = null; go(p, detail); }, true);
  if (p !== S.page) S.tsaveErr = null; S.page = p; if (detail !== undefined) S.detail = detail; closePop(); render(); $('#view').scrollTop = 0; }
// sidebar, menu drawer, logo, live bar: App.tsx
function allTours(){ if (S.live) return toast('End or close the live game first'); if (teamDirty()) return go('tours'); S.tour = null; go('tours'); }
function goBack(){
  if (S.page === 'game') { const g = D().games.find(x => x.id === S.detail); return S.ui.backTo === 'matchdetail' && g ? go('matchdetail', g.sid) : go('match'); }
  if (S.page === 'manual') return S.form?.from === 'game' ? go('game', S.form.gameId) : go('match');
  go(PARENT[S.page] || 'match');
}

let ovWin = null;
function openOverlay(){
  if (ovWin && !ovWin.closed) { ovWin.focus(); return; }
  ovWin = window.open('studio.html?tour=' + encodeURIComponent(S.tour.id), 'nrel-overlay-studio', 'width=1500,height=900');
  toast('Overlay Studio opened in its own window');
}

function studioScenes(){ return { names: S.tour?.ovScenes || [], from: S.tour?.ovFrom || '' }; }
/* ---- sample Overlay Studio project (in the page only, never saved) ---- */
const MEM_OV = {};
(function buildSampleOverlay(){
  const B = { parent:null, rot:0, sx:1, sy:1, op:1, vis:true, lock:false, binds:[], pulse:false, pc:.63, color:'#FFFFFF', ca:1, size:28, align:'center', text:'', font:'(Default)', fontCustom:'', fontFile:'', fontUrl:'', media:'solid', asset:'', src:'', keep:true, replace:true, loop:true, yaw:180, pitch:0, mzoom:1, anim:'', ufill:1, rad:0, sw:0, scol:'#FFFFFF', sca:1, sh:false, shc:'#000000', sha:.5, shb:12, shy:4, fw:800, ls:0, up:false, fit:'', kf:null };
  let n = 0;
  const R = (x, y, w, h, color, o = {}) => ({ ...B, id:'sm' + (++n), kind:'panel', name:'Box', x, y, w, h, color, ...o });
  const T = (x, y, w, h, text, size, color = '#FFFFFF', o = {}) => ({ ...B, id:'sm' + (++n), kind:'text', name:text, x, y, w, h, text, size, color, ...o });
  const BL = '#2F7BFF', RD = '#E5484D', DK = '#0E1320', PN = '#182033', GD = '#F5C451', AC = '#D7FF6A';
  const page = (name, els) => ({ id:'sp' + (++n), name, dur:600, els });
  const slots = (x, color, names) => names.flatMap((nm, i) => [R(x + i * 128, 900, 120, 150, PN, { rad:8, sw:3, scol:color }), T(x + i * 128, 1000, 120, 40, nm, 22)]);
  const pages = [
    page('Starting soon', [R(0,0,1920,1080,DK), R(0,0,1920,8,AC), R(0,1072,1920,8,AC), T(0,330,1920,80,'WINTER CUP 2026',44,GD), T(0,420,1920,170,'STARTING SOON',140), T(0,620,1920,70,'FS  vs  KS  ·  Game 3',48,'#B8C2D9')]),
    page('Draft pick', [R(0,870,1920,210,DK,{ca:.92}), R(0,870,960,6,BL), R(960,870,960,6,RD), ...slots(30,BL,['Nova','Kite','Blaze','Mochi','Tempo']), ...slots(1250,RD,['Rin','Vex','Kuro','Juno','Pip']), R(760,895,400,160,PN,{rad:12}), T(760,905,400,50,'BAN PHASE',26,GD), T(760,955,400,90,'0:27',72)]),
    page('In-game', [R(660,0,600,86,DK,{ca:.92,rad:0}), R(660,0,120,86,BL), R(1140,0,120,86,RD), T(660,0,120,86,'FS',34), T(1140,0,120,86,'KS',34), T(780,0,160,86,'14',46), T(980,0,160,86,'9',46), T(900,0,120,86,'12:41',24,GD), R(780,86,360,30,PN), T(780,86,180,30,'38.2k gold',18,'#9DB6FF'), T(960,86,180,30,'33.9k gold',18,'#FF9DA1')]),
    page('Player stat', [R(1440,200,450,620,DK,{ca:.94,rad:14}), T(1440,215,450,60,'PLAYER STATS',30,GD), ...['Nova','Kite','Blaze','Mochi','Tempo'].flatMap((nm, i) => [R(1460,290 + i*102,410,90,PN,{rad:10}), R(1460,290 + i*102,8,90,BL), T(1480,295 + i*102,200,44,nm,28,'#FFFFFF',{align:'left'}), T(1480,335 + i*102,200,40,['5/1/7','3/2/11','8/1/4','6/3/5','0/2/14'][i],22,'#B8C2D9',{align:'left'}), T(1690,300 + i*102,170,70,['92','88','97','85','90'][i],40,AC,{align:'right'})])]),
    page('Player Key', [R(60,700,640,300,DK,{ca:.95,rad:16}), R(60,700,12,300,BL), T(100,720,560,50,'KEY PLAYER',28,GD,{align:'left'}), T(100,770,560,110,'Blaze',96,'#FFFFFF',{align:'left'}), T(100,880,560,50,'FS · Mid · Tulen',30,'#B8C2D9',{align:'left'}), T(100,930,560,50,'8 / 1 / 4   ·   KDA 12.0',30,AC,{align:'left'})]),
    page('Summary', [R(260,140,1400,800,DK,{ca:.95,rad:18}), T(260,170,1400,80,'GAME 3 SUMMARY',48,GD), R(300,280,640,600,PN,{rad:12}), R(980,280,640,600,PN,{rad:12}), R(300,280,640,10,BL), R(980,280,640,10,RD), T(300,310,640,90,'FS',72), T(980,310,640,90,'KS',72), ...['Kills','Gold','Towers','Lords'].flatMap((k, i) => [T(300,430 + i*110,640,50,['22','61.4k','9','2'][i],54), T(980,430 + i*110,640,50,['13','52.1k','3','0'][i],54), T(860,440 + i*110,200,40,k.toUpperCase(),22,'#8A93A8')])]),
    page('MVP', [R(0,0,1920,1080,'#000000',{ca:.55}), R(610,170,700,740,DK,{rad:20,sw:4,scol:GD}), T(610,210,700,90,'MVP',80,GD), R(810,320,300,300,PN,{rad:150,sw:6,scol:BL}), T(810,320,300,300,'BL',110), T(610,650,700,100,'Blaze',80), T(610,760,700,60,'Rating 9.7  ·  8 / 1 / 4',34,AC)]),
    page('Match result', [R(0,300,1920,480,DK,{ca:.95}), R(0,300,1920,10,BL), R(0,770,1920,10,BL), T(0,360,1920,80,'WINNER',40,GD), T(0,440,1920,180,'FULLSENSE',150), T(0,640,1920,90,'2  –  1',70,AC)]),
    page('Be right back', [R(0,0,1920,1080,DK), R(860,380,200,8,AC), T(0,410,1920,170,'BE RIGHT BACK',130), T(0,600,1920,60,'Game 4 starts in a few minutes',40,'#B8C2D9')]),
    page('Caster', [R(80,880,820,140,DK,{ca:.95,rad:14}), R(80,880,12,140,AC), T(120,895,760,60,'Ploy  &  Mek',46,'#FFFFFF',{align:'left'}), T(120,955,760,50,'CASTERS · WINTER CUP 2026',24,GD,{align:'left'})]),
  ];
  MEM_OV['Winter Cup overlays (sample)'] = { app:'rov-overlay-studio-web', version:2, width:1920, height:1080, pages, sample:true, modified: new Date().toISOString() };
})();
function feedFrames(){ const L = S.tour && MEM_OV[S.tour.ovFrom]; if (!L) return;
  $$('iframe[data-mem]').forEach(f => { if (f._fed) return; f._fed = true; const send = () => { try { f.contentWindow.postMessage({ type:'layout', layout:L }, '*'); f.contentWindow.postMessage({ type:'show', page:f.dataset.mem, animate:false }, '*'); } catch {} }; f.addEventListener('load', send); send(); }); }
async function fetchOvProject(id){ if (MEM_OV[id]) return MEM_OV[id].pages.map(x => x.name); const r = await fetch('api/project?tour=' + encodeURIComponent(id), { cache:'no-store' }); if (!r.ok) return null; const j = await r.json(); return (j.pages || []).map(x => x.name || x.id).filter(Boolean); }
function setOvScenes(id, names){ const t = S.tour; t.ovScenes = names; t.ovFrom = id; t.ovAt = new Date();
  if (S.setup) { const keep = S.setup.scenes.filter(n => names.includes(n)); S.setup.all = names; S.setup.scenes = keep.length ? keep : names.slice(); } }
async function autoImportScenes(){ const t = S.tour; if (!t || t._ovTried) return; t._ovTried = true;
  if (t.ovFrom) return refreshScenes(false);
  let names = null; try { names = await fetchOvProject(t.id); } catch {}
  if (names && names.length) setOvScenes(t.id, names);
  else if (t.sample) { const id = 'Winter Cup overlays (sample)'; setOvScenes(id, MEM_OV[id].pages.map(x => x.name)); }
  if (S.page === 'live') render(); }
async function refreshScenes(loud){ const t = S.tour; if (!t?.ovFrom) return;
  try { const names = await fetchOvProject(t.ovFrom); if (!names) throw 0; const old = (t.ovScenes || []).join('|'), added = names.filter(n => !(t.ovScenes || []).includes(n));
    setOvScenes(t.ovFrom, names); if (S.setup) S.setup.scenes = S.setup.scenes.concat(added.filter(n => !S.setup.scenes.includes(n)));
    if (old !== names.join('|') || loud) { if (S.page === 'live') render(); if (loud) toast(old === names.join('|') ? 'Scenes are up to date' : `Scenes updated · ${names.length} from ${t.ovFrom}`); } }
  catch { if (loud) toast('Could not read the Overlay Studio project'); } }
async function layoutOf(id){ if (MEM_OV[id]) return MEM_OV[id]; const r = await fetch('api/project?tour=' + encodeURIComponent(id), { cache:'no-store' }); if (!r.ok) throw new Error('read'); return r.json(); }
async function addScenesFromFile(file){
  let j; try { j = JSON.parse(await file.text()); } catch { return toast('That file is not an Overlay Studio project'); }
  const extra = Array.isArray(j.pages) ? j.pages : (j.els ? [j] : []);
  if (!extra.length) return toast('No scenes found in that file');
  const t = S.tour; let base = { app:'rov-overlay-studio-web', version:2, width:1920, height:1080, pages:[] };
  if (t.ovFrom) { try { base = await layoutOf(t.ovFrom); } catch {} }
  const names = new Set(base.pages.map(x => x.name)), added = [];
  const pages = base.pages.concat(extra.map(pg => { let nm = pg.name || pg.id || 'Scene', k = 2; while (names.has(nm)) nm = `${pg.name || 'Scene'} (${k++})`; names.add(nm); added.push(nm); return { ...pg, name:nm }; }));
  const root = (t.ovFrom || t.id).replace(/ \+ added scenes$/, ''), id = root + ' + added scenes';
  MEM_OV[id] = { ...base, pages, added:true, modified:new Date().toISOString() };
  setOvScenes(id, pages.map(x => x.name)); if (S.setup) S.setup.scenes = S.setup.scenes.concat(added.filter(n => !S.setup.scenes.includes(n)));
  closeModal(); toast(`${added.length} scene${added.length === 1 ? '' : 's'} added from ${file.name}`); render(); }
async function openImportScenes(){
  modal(`<h2>Choose an Overlay Studio project</h2><p class="sub" style="margin-top:-6px">This tournament uses the scenes of one project. Pick the one you designed for it.</p><div id="ovList" class="ovlist"><p class="sub">Looking for projects…</p></div>
    <div class="mfoot"><button class="btn line" id="ovFile" title="An Overlay Studio project file (.json) from anywhere on this computer">+ Add scenes from a file…</button><span style="flex:1"></span><button class="btn ghost" id="mCancel">Cancel</button></div>
    <input type="file" id="ovFileIn" accept=".json,application/json" hidden>`, () => { $('#mCancel').onclick = closeModal; $('#ovFile').onclick = () => $('#ovFileIn').click(); $('#ovFileIn').onchange = e => { const f = e.target.files[0]; if (f) addScenesFromFile(f); }; });
  let list = [];
  try { const r = await fetch('api/tours', { cache:'no-store' }); list = (await r.json()).tours || []; } catch {}
  list = Object.keys(MEM_OV).map(id => ({ id, modified: MEM_OV[id].modified })).concat(list);
  const rows = await Promise.all(list.map(async x => { let names = null; try { names = await fetchOvProject(x.id); } catch {} return { ...x, names: names || [] }; }));
  const box = $('#ovList'); if (!box) return;
  box.innerHTML = rows.length ? rows.map((x, i) => `<button class="ovp ${x.id === S.tour.ovFrom ? 'on' : ''}" data-ovp="${i}" ${x.names.length ? '' : 'disabled'}><span class="row" style="gap:8px;flex-wrap:nowrap"><b>${esc(x.id)}</b>${MEM_OV[x.id]?.added ? '<span class="sub" style="font-size:11px">in this page only</span>' : ''}${x.id === S.tour.ovFrom ? '<span class="ovuse">✓ Linked</span>' : ''}<span class="sp" style="flex:1"></span><span class="sub" style="font-size:12px;white-space:nowrap">${x.names.length ? `${x.names.length} scene${x.names.length === 1 ? '' : 's'}` : 'No scenes yet'}${x.modified ? ' · saved ' + dmy(x.modified.slice(0, 10)) : ''}</span></span>${x.names.length ? `<span class="ovnames">${esc(x.names.join(' · '))}</span>` : ''}</button>`).join('')
    : '<p class="sub">No Overlay Studio projects found. Design scenes in Overlay Studio and save, then import here.</p>';
  $$('[data-ovp]').forEach(b => b.onclick = () => { const x = rows[+b.dataset.ovp]; setOvScenes(x.id, x.names); closeModal(); toast(`${x.names.length} scene${x.names.length === 1 ? '' : 's'} imported from ${x.id}`); render(); });
}
addEventListener('storage', e => { if (S.tour && e.key === 'rovStudio.project:' + S.tour.id) { const { names } = studioScenes();
  if (S.setup) { S.setup.scenes = S.setup.scenes.filter(n => names.includes(n)).concat(names.filter(n => !S.setup.all.includes(n))); S.setup.all = names; }
  if (S.live) S.live.scenes = S.live.scenes.filter(n => names.includes(n));
  if (S.page === 'live') render(); toast('Scenes updated from Overlay Studio'); } });

function render(){
  const home = !S.tour;
  parkFrames();
  bump();   // React draws the shell, and the page when it is a React component (pages/)
  const pg = home ? 'tours' : S.page; if (!isReactPage(pg)) (PAGES[pg] || PAGES.match)(); wireFind();
  restoreFrames(); if (S.page === 'live') fitMonitors();
  tickClock();
}
const framePark = () => { let p = $('#framePark'); if (!p) { p = document.createElement('div'); p.id = 'framePark'; p.setAttribute('aria-hidden', 'true'); p.style.cssText = 'position:fixed;left:-40000px;top:0;width:1920px;height:1080px;overflow:hidden;pointer-events:none'; document.body.appendChild(p); } return p; };
const frameKey = f => (f.closest('.pg-t') ? 'th' : f.closest('.scard-t') ? 'card' : f.closest('.pv') ? 'pv' : f.closest('.lay') ? 'pg' : 'x') + '|' + f.getAttribute('src');
function parkFrames(){ const pk = framePark(); if (!pk.moveBefore) return; $$('#page iframe').forEach(f => { f.dataset.k = frameKey(f); try { pk.moveBefore(f, null); } catch {} }); }
function restoreFrames(){ const pk = framePark(); if (!pk.moveBefore) return;
  $$('#page iframe').forEach(n => { const k = frameKey(n), old = [...pk.children].find(x => x.dataset.k === k); if (!old) return;
    try { n.parentNode.moveBefore(old, n); old.style.transform = n.style.transform; n.remove(); } catch {} });
  while (pk.children.length > 48) pk.firstElementChild.remove(); }
function hookFrame(f){ if (f._hook) return; f._hook = true; f.addEventListener('load', () => { f._ready = false; setTimeout(() => f._ready = true, 220); }); }
function frameReady(f){ return new Promise(res => { if (!f) return res(); hookFrame(f);
  let doc = null; try { doc = f.contentDocument; } catch {}
  if (f._ready || (doc && doc.readyState === 'complete' && doc.location.href !== 'about:blank' && f._ready !== false)) { f._ready = true; return res(); }
  const t0 = Date.now(), tick = () => (f._ready || Date.now() - t0 > 2500) ? res() : setTimeout(tick, 40); tick(); }); }
const PAGES = {};

/* =================================================================== tournament list */
// the next match still to be played
function nextMatch(t){
  const db = t.db, now = todayISO();
  const won = (s, tag) => db.games.filter(g => g.sid === s.id && g.win === tag).length;
  const open = db.series.filter(s => !s.removed && Math.max(won(s, s.a), won(s, s.b)) < Math.ceil(s.bo / 2)).sort((a, b) => (a.date || '9').localeCompare(b.date || '9'));
  const s = open.find(x => !x.date || x.date >= now) || open[0];
  if (!s) return null;
  const tm = tag => db.teams.find(x => x.tag === tag) || { tag, name: tag };
  const when = !s.date ? 'No date yet' : s.date === now ? 'Today' : daysBetween(now, s.date) === 1 ? 'Tomorrow' : niceDate(s.date, s.date.slice(0,4) !== now.slice(0,4));
  return { a: tm(s.a), b: tm(s.b), when: `${when}${s.date && s.date < now ? ' · overdue' : ''} · BO${s.bo}` };
}
const ICO = {
  plus:'<svg class="bi" viewBox="0 0 16 16" fill="currentColor"><path d="M7.2 2h1.6v5.2H14v1.6H8.8V14H7.2V8.8H2V7.2h5.2z"/></svg>',
  imp:'<svg class="bi" viewBox="0 0 16 16" fill="currentColor"><path d="M1 3h5l1.5 1.5H15V13H1z" opacity=".45"/><path d="M7.2 6h1.6v3.1l1.3-1.3 1.1 1.1L8 12 4.8 8.9l1.1-1.1 1.3 1.3z"/></svg>',
  trophy:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 3h12v2h3v3a5 5 0 0 1-4.6 5A6 6 0 0 1 13 16.9V19h4v2H7v-2h4v-2.1A6 6 0 0 1 7.6 13 5 5 0 0 1 3 8V5h3zm0 4H5v1a3 3 0 0 0 1.2 2.4A6 6 0 0 1 6 9zm12 0v2c0 .5 0 1-.2 1.4A3 3 0 0 0 19 8V7z"/></svg>',
};
/* hero videos: real clips from the hero videos folder when it can be read; sample clips (the hero picture in motion) otherwise */
const BLOB_NAMES = {};   // web version: a file chosen in the browser plays from memory
const clipName = v => BLOB_NAMES[v] || String(v || '').split(/[\\/]/).pop();
const dirOf = v => String(v || '').replace(/[\\/][^\\/]*$/, '');
// the folder the picker lists: the last one used, else where this bundle's clips are, else the test folder next to the hero pictures
function heroVideoDir(entries = []){
  if (S.vidDir) return S.vidDir;
  const has = entries.find(x => isRealClip(x.video) && !/^blob:/.test(x.video)); if (has) return dirOf(has.video);
  const pk = S.paths?.heroes || ''; if (/^[A-Za-z]:/.test(pk)) return pk.replace(/[\\/][^\\/]+[\\/][^\\/]+$/, '') + '\\Overlay asset\\Hero videos (test)';
  return window.NREL_WEB?.on ? 'This browser\\Hero videos (test)' : '';
}
async function listClips(dir){
  if (!dir) return null;
  try { const r = await fetch('api/tm/ls?path=' + encodeURIComponent(dir) + '&ext=.webm,.mp4,.mov'); if (!r.ok) return null; return (await r.json()).files || []; } catch { return null; }
}
const fmtDur = t => isFinite(t) && t > 0 ? `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, '0')}` : '';
async function videoPicker(e, done, pic = '', tall = false, entries = []){
  const base = normName(e.label || e.key || 'clip') || 'clip';
  let dir = heroVideoDir(entries), files = await listClips(dir), real = !!files;
  // a clip belongs to this hero when its name, without the clip type, is the hero's name
  const mine = fs => fs.filter(f => normName(f.name.replace(/\.[^.]+$/, '').replace(CLIP_SUFFIX, '')) === base);
  const sample = [[base + '_pick.webm', 'WebM · 0:04 · plays once', 'pick'], [base + '_intro.webm', 'WebM · 0:06 · plays once', 'intro'], [base + '_idle_loop.webm', 'WebM · 0:10 · loops', 'loop'], [base + '_showcase.mp4', 'MP4 · 0:12 · plays once', 'show']];
  let clips = [];
  const build = () => {
    clips = real ? mine(files).map(f => ({ name: f.name, path: f.path, meta: f.name.split('.').pop().toUpperCase() })) : sample.map(([n, m, k]) => ({ name: n, path: 'assets/media/' + n, meta: m, k }));
    // the hero's current clip, or one chosen with Choose a file…, stays in the list
    if (e.video && !clips.some(c => c.path === e.video)) clips.unshift({ name: clipName(e.video), path: e.video, meta: 'Current video', k: 'pick' });
  };
  build();
  let gone = !!S.sim.fileMissing; if (gone) clips = [];
  let sel = Math.max(0, clips.findIndex(c => c.path === e.video));
  const isVid = c => isRealClip(c.path) || /^blob:/.test(c.path), src = c => /^blob:/.test(c.path) ? c.path : clipUrl(c.path);
  const vthumb = c => `<span class="vth ${tall ? 'tall' : ''} ${isVid(c) ? 'real' : ''}">${isVid(c) ? `<video src="${src(c)}" muted loop playsinline preload="metadata"></video>` : `<span class="vpic va-${c.k}">${pic}</span>`}<i>▶</i></span>`;
  const draw = () => { const c = clips[sel]; modal(`<h2>${e.video ? 'Replace' : 'Add'} video · ${esc(e.label || e.key)}</h2>
    <p class="sub" style="margin:-8px 0 0">Used on overlay layers set to <b>Video</b>. The picture stays for layers set to <b>Picture</b>.</p>
    <div class="vpk">
      <div class="vstage">${c ? `<div class="vprev ${tall ? 'tall' : ''}" style="margin:0">${isVid(c) ? `<video class="vreal" src="${src(c)}" autoplay loop muted playsinline></video>` : `<div class="vpic va-${c.k}">${pic}</div><div class="vbar"><i style="animation-duration:${[4, 6, 10, 12][sel] || 6}s"></i></div>`}<span class="vplay">▶ ${esc(c.name)}</span></div>`
        : `<div class="vprev vnone ${tall ? 'tall' : ''}" style="margin:0"><span>${gone ? 'Folder not found' : `No clip for ${esc(e.label || e.key)} in this folder`}</span></div>`}</div>
      <div class="vlist">${clips.map((x, i) => `<button class="vopt ${i === sel ? 'on' : ''}" data-vi="${i}" aria-pressed="${i === sel}">${vthumb(x)}<span class="vtx"><b>${esc(x.name)}</b><small data-vm="${i}">${esc(x.meta)}</small></span>${i === sel ? '<span class="vchk">✓</span>' : ''}</button>`).join('')
        || (gone ? `<div class="vempty">Can't open <b>${esc(clipName(dir) || 'the videos folder')}</b>.<br>It may have been moved or renamed. Choose another folder, or a file.</div>` : `<div class="vempty">No clips named <b>${esc(base)}_…</b> in this folder.<br>Choose a file, or another folder.</div>`)}</div>
    </div>
    <div class="mfoot vfoot"><span class="vdir" title="${esc(dir)}">${gone ? `Folder: <b>${esc(clipName(dir) || 'Hero videos')}</b> <span class="errt">not found</span>` : real ? `Folder: <b>${esc(clipName(dir))}</b>` : 'Sample clips'} <button class="btn txt" id="vDir">${real ? 'Change…' : 'Choose folder…'}</button></span>
      <span style="flex:1"></span><button class="btn line" id="vFile">Choose a file…</button><button class="btn ghost" id="vNo">Cancel</button><button class="btn pri" id="vOk" ${c ? '' : 'disabled'}>${e.video ? 'Replace' : 'Add video'}</button></div>`, () => {
    $('#modal').classList.add('wide');
    $$('[data-vi]').forEach(x => { x.onclick = () => { sel = +x.dataset.vi; draw(); }; x.ondblclick = () => { sel = +x.dataset.vi; $('#vOk').click(); }; });
    // thumbnails play on hover; the length shows once the clip is read
    $$('#modal .vopt').forEach(o => { const v = o.querySelector('video'); if (!v) return; const i = +o.dataset.vi;
      v.onloadedmetadata = () => { const d = fmtDur(v.duration), m = $(`[data-vm="${i}"]`); if (d && m && !/·/.test(m.textContent)) m.textContent += ' · ' + d; };
      o.onmouseenter = () => v.play().catch(() => {}); o.onmouseleave = () => { v.pause(); v.currentTime = 0; }; });
    $('#vNo').onclick = closeModal;
    $('#vOk').onclick = () => { if (!clips[sel]) return; e.video = clips[sel].path; closeModal(); done(); };
    $('#vDir').onclick = async () => { const d = await choosePath({ kind:'folder', title:'Choose the hero videos folder', start: dir });
      if (!d) return; S.vidDir = dir = d; gone = false; files = await listClips(d); real = !!files; build(); sel = 0; draw(); };
    $('#vFile').onclick = async () => {
      let path = '', name = '';
      if (window.NREL_WEB?.on) {   // web version: play the chosen file from memory
        const f = await new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'video/*,.webm,.mp4,.mov'; i.onchange = () => ok(i.files[0] || null); i.addEventListener('cancel', () => ok(null)); i.click(); });
        if (f) { path = URL.createObjectURL(f); name = BLOB_NAMES[path] = f.name; }
      } else { path = await choosePath({ kind:'file', title:`Choose a video for ${e.label || e.key}`, start: dir }); name = clipName(path); }
      if (!path) return;
      if (!/\.(webm|mp4|mov)$/i.test(name)) return toast('Choose a WebM, MP4 or MOV video');
      clips = clips.filter(x => x.path !== path); clips.unshift({ name, path, meta: name.split('.').pop().toUpperCase() + ' · chosen file' }); sel = 0; draw(); };
  }); };
  draw();
}
function videoPreview(e, pic, tall){
  modal(`<h2>${esc(e.label || e.key)}<span class="sp"></span><span class="sub" style="font-size:13px;font-weight:500">${esc(clipName(e.video))}</span></h2>
    <div class="vprev ${tall ? 'tall' : ''}">${isRealClip(e.video) ? `<video class="vreal" src="${clipUrl(e.video)}" autoplay loop muted playsinline></video><span class="vplay">▶ Playing</span></div>` : `<div class="vpic va-${/_pick\./.test(e.video) ? 'pick' : /_intro\./.test(e.video) ? 'intro' : /loop/.test(e.video) ? 'loop' : 'show'}">${pic}</div><span class="vplay">▶ Playing</span><div class="vbar"><i></i></div></div>`}
    <div class="mfoot"><span style="flex:1"></span><button class="btn ghost" id="vClose">Close</button></div>`, () => { $('#vClose').onclick = closeModal; });
}
const CLIP_SUFFIX = /[_\- ](pick|intro|idle[_\- ]?loop|loop|showcase|anim|clip)$/i;
function mockVideoFolder(entries){
  const files = [], typo = new Set();
  entries.forEach((e, i) => { const base = normName(e.label || e.key); if (!base) return;
    if (i % 17 === 6) return;                                                // no clip for this hero
    if (i % 29 === 4 && base.length > 4) { typo.add(i); files.push(base.slice(0, -1) + '_pick.webm'); return; }   // misspelt file name
    files.push(base + (i % 3 ? '_intro' : '_pick') + (i % 7 === 2 ? '.mp4' : '.webm')); });
  files.push('tournament_opener.webm', 'caster_bumper.mp4');
  return files;
}
// a clip from a real folder (on disk, or imported into this browser) plays for real; sample clips are pictures in motion
const isRealClip = v => /^[A-Za-z]:[\\/]|^This browser[\\/]|^blob:/.test(v || '');
const clipUrl = v => /^blob:/.test(v) ? v : 'api/tm/media?p=' + encodeURIComponent(v);
// Import pictures, step 2: what each picture will do before anything changes
const SAMPLE_NEW = ['Aurora', 'Kael', 'Sable', 'Vex'];
const IS_PIC = /\.(png|jpe?g|webp)$/i, IS_VID = /\.(webm|mp4|mov)$/i;
// Import, step 2: pictures and videos from one or more folders, grouped by name, matched to entries; new names can become new entries
async function assetImportReview(b, folders, done, back, u){
  let real = [];
  for (const d of folders) { try { const r = await fetch('api/tm/ls?path=' + encodeURIComponent(d) + '&ext=.png,.jpg,.jpeg,.webp,.webm,.mp4,.mov'); if (r.ok) real.push(...((await r.json()).files || [])); } catch {} }
  const isReal = real.length > 0, word = b.kind === 'items' ? 'item' : 'hero';
  // without a readable folder: the bundle's own names, one misspelling and a few new names (design prototype)
  const files = isReal ? real : [
    ...b.entries.filter((e, i) => i % 11 !== 3).map(e => (e.label || e.key) + '.png'),
    ...(b.entries[3] ? [(b.entries[3].label || '').replace(/[aeiou](?=[^aeiou]*$)/i, '') + '.png'] : []),
    ...SAMPLE_NEW.map(n => n + '.png'), ...mockVideoFolder(b.entries), 'kael_pick.webm', 'aurora_intro.webm'
  ].map(n => ({ name: n, path: (IS_VID.test(n) ? 'assets/media/' : 'assets/') + n }));
  if (S.sim.emptyFolder || (isReal && !files.length)) return modal(`<h2>Import</h2>
    <p class="steps">1 · Choose folders<span>→</span><b>2 · Check matches</b></p>
    <div class="ovempty" style="cursor:default"><b>No pictures or videos found</b><span>Nothing in ${folders.map(d => `<b>${esc(clipName(d))}</b>`).join(', ')} can be imported. Pictures: .png .jpg .jpeg .webp · Videos: .webm .mp4 .mov</span></div>
    <div class="mfoot"><button class="btn ghost" id="ieBack">‹ Back</button><span style="flex:1"></span><button class="btn ghost" onclick="closeModal()">Cancel</button><button class="btn pri" disabled>Next</button></div>`, () => { $('#ieBack').onclick = back; });
  // group files by name: Aleister.png + aleister_pick.webm are one hero
  const groups = {}, base = f => f.name.replace(/\.[^.]+$/, '').replace(CLIP_SUFFIX, '');
  files.forEach(f => { const k = normName(base(f)); if (!k) return; const g = groups[k] ??= { key: k, label: '', pic: null, vids: [] };
    if (IS_PIC.test(f.name)) { g.pic = g.pic || f; g.label = base(f); } else if (IS_VID.test(f.name)) { g.vids.push(f); if (!g.label) g.label = base(f).replace(/[_\-]+/g, ' '); } });
  const rank = n => /_pick\./i.test(n) ? 0 : /_intro\./i.test(n) ? 1 : 2;
  const list = Object.values(groups).map(g => ({ ...g, vid: g.vids.sort((a, c) => rank(a.name) - rank(c.name))[0] || null }));
  const byName = {}; b.entries.forEach((e, i) => { byName[normName(e.label)] = i; if (e.key) byName[normName(e.key)] ??= i; });
  const matched = [], other = [];
  list.forEach(g => { const i = byName[g.key]; if (i == null) other.push(g); else matched.push({ ...g, i }); });
  const takenPic = new Set(matched.filter(g => g.pic).map(g => g.i)), takenVid = new Set(matched.filter(g => g.vid).map(g => g.i));
  // a close name is matched to that entry; a new name with a picture becomes a new entry; a lone clip (an opener, a bumper) is skipped
  other.forEach(g => { g.near = nearEntry(g.label, b.entries, g.pic ? takenPic : takenVid);   // a misspelt file can join a hero that has no file of that kind here
    g.to = g.near >= 0 ? g.near : g.pic ? 'new' : 'skip'; });
  let rep = u.replaceSame !== false, openM = false;
  const nPic = files.filter(f => IS_PIC.test(f.name)).length, nVid = files.filter(f => IS_VID.test(f.name)).length;
  const what = g => [g.pic && 'picture', g.vid && (g.vids.length > 1 ? `${g.vids.length} clips` : 'video')].filter(Boolean).join(' + ');
  const th = g => isReal ? (g.pic ? `<img class="pth" src="${clipUrl(g.pic.path)}" alt="" loading="lazy">` : `<video class="pth vmv" src="${clipUrl(g.vid.path)}" muted loop playsinline preload="metadata"></video>`)
    : g.i != null || g.to >= 0 ? `<span class="pth">${(e => b.kind === 'items' ? itm(e.label) : hc(e.key, '', 'icon'))(b.entries[g.i ?? g.to])}</span>` : `<span class="pth none">${esc(initials(g.label))}</span>`;
  const changes = (e, g) => (g.pic && (!e.image || rep) ? 1 : 0) + (g.vid && (!e.video || rep) ? 1 : 0);
  const draw = () => {
    const had = matched.filter(g => (g.pic && b.entries[g.i].image) || (g.vid && b.entries[g.i].video)).length;
    const nUpd = matched.filter(g => changes(b.entries[g.i], g)).length + other.filter(g => typeof g.to === 'number').length, nNew = other.filter(g => g.to === 'new').length;
    modal(`<h2>Import</h2>
    <p class="sub" style="margin:-8px 0 14px">From <b title="${esc(folders.join(' · '))}">${folders.map(d => esc(clipName(d))).join('</b> + <b>')}</b> · ${nPic} picture${nPic === 1 ? '' : 's'}, ${nVid} video${nVid === 1 ? '' : 's'}${isReal ? ' · hover a row to play its clip' : ''}</p>
    <div class="vsum"><span class="ok">✓ ${matched.length} ${word}${matched.length === 1 ? '' : 'es'} matched</span>${other.length ? `<span class="warn">${other.length} new or unknown name${other.length === 1 ? '' : 's'}</span>` : ''}</div>
    ${other.length ? `<h3 class="vh">New or unknown names <span class="sub">· add as a new ${word}, use for one you have, or skip</span></h3>
    <div class="vun">${other.map((g, k) => `<div class="pnew">${th(g)}<span class="vtx"><b>${esc(g.label)}</b><small>${g.near >= 0 ? `Looks like <b>${esc(b.entries[g.near].label)}</b> · ` : ''}${what(g)}</small></span>
      <select class="field sm" data-ao="${k}" aria-label="What to do with ${esc(g.label)}">
        ${g.near >= 0 ? `<option value="${g.near}" ${g.to === g.near ? 'selected' : ''}>Use for ${esc(b.entries[g.near].label)} (suggested)</option>` : ''}
        <option value="new" ${g.to === 'new' ? 'selected' : ''}>+ Add as new ${word}</option>
        <option value="skip" ${g.to === 'skip' ? 'selected' : ''}>Skip</option>
        <optgroup label="Use for ${word}">${b.entries.map((e, i) => i === g.near ? '' : `<option value="${i}" ${g.to === i ? 'selected' : ''}>${esc(e.label || e.key)}</option>`).join('')}</optgroup>
      </select></div>`).join('')}</div>` : ''}
    ${had ? `<div class="lbl" style="margin-top:16px">${had} ${word}${had === 1 ? '' : 'es'} already have a picture or video<div class="seg" style="margin-top:6px"><button data-ar="1" class="${rep ? 'on' : ''}">Replace them</button><button data-ar="0" class="${rep ? '' : 'on'}">Keep what they have</button></div></div>` : ''}
    <details class="vmd" ${openM ? 'open' : ''}><summary>Matched ${word}es (${matched.length})</summary>
      <div class="vml pml">${matched.map(g => `<div>${th(g)}<span>${esc(g.label)}</span><span>→</span><b>${esc(b.entries[g.i].label)}</b><small>${what(g)}</small></div>`).join('')}</div></details>
    <div class="mfoot"><button class="btn ghost" id="aiBack">Back</button><span style="flex:1"></span><button class="btn ghost" onclick="closeModal()">Cancel</button><button class="btn pri" id="aiGo" ${nUpd + nNew ? '' : 'disabled'}>${[nUpd && `Update ${nUpd} ${word}${nUpd === 1 ? '' : 'es'}`, nNew && `add ${nNew} new`].filter(Boolean).join(' + ') || 'Nothing to import'}</button></div>`, () => {
      $('#modal').classList.add('wide');
      $('.vmd').ontoggle = () => { openM = $('.vmd').open; };
      $$('[data-ao]').forEach(x => x.onchange = () => { const v = x.value; other[+x.dataset.ao].to = v === 'new' || v === 'skip' ? v : +v; draw(); });
      $$('[data-ar]').forEach(x => x.onclick = () => { rep = x.dataset.ar === '1'; u.replaceSame = rep; draw(); });
      $$('#modal video.pth').forEach(v => { const row = v.parentElement; row.onmouseenter = () => v.play().catch(() => {}); row.onmouseleave = () => { v.pause(); v.currentTime = 0; }; });
      $('#aiBack').onclick = back;
      $('#aiGo').onclick = () => {
        const put = (e, g, force) => { if (g.pic && (force || !e.image || rep)) { e.image = g.pic.path; e.src = isReal ? clipUrl(g.pic.path) : ''; } if (g.vid && (force || !e.video || rep)) e.video = g.vid.path; };
        matched.forEach(g => put(b.entries[g.i], g));
        other.forEach(g => { if (typeof g.to === 'number') put(b.entries[g.to], g, true);
          else if (g.to === 'new') { const e = { key: g.label, label: g.label, image: '', video: '' }; put(e, g, true); b.entries.push(e); } });
        if (nVid) S.vidDir = folders[0];
        closeModal(); done(); toast([nUpd && `${nUpd} ${word}${nUpd === 1 ? '' : 'es'} updated`, nNew && `${nNew} new ${word}${nNew === 1 ? '' : 'es'} added`].filter(Boolean).join(' · ')); };
    });
  };
  draw();
}
// the closest entry name to a file name that matched nothing (a misspelling), or -1
function nearEntry(name, entries, skip = new Set()){
  const n = normName(name); if (n.length < 4) return -1;
  const dist = (a, c) => { let prev = Array.from({ length: c.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) { const cur = [i]; for (let j = 1; j <= c.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === c[j - 1] ? 0 : 1)); prev = cur; } return prev[c.length]; };
  let best = -1, bd = 99; entries.forEach((e, i) => { if (skip.has(i)) return; const d = dist(n, normName(e.label || e.key)); if (d < bd) { bd = d; best = i; } });
  return bd <= Math.max(1, Math.floor(n.length / 4)) ? best : -1;
}

/* ---------- folder / file chooser drawn by the app (the Windows one can open hidden behind other windows) ---------- */
const PKI = {
  folder:'<svg viewBox="0 0 20 20" fill="currentColor"><path d="M2 4.5A1.5 1.5 0 0 1 3.5 3h4l2 2h7A1.5 1.5 0 0 1 18 6.5v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 2 14.5z"/></svg>',
  file:'<svg viewBox="0 0 20 20" fill="currentColor"><path d="M5 2h6l4 4v11.5a.5.5 0 0 1-.5.5h-9a.5.5 0 0 1-.5-.5zM11 2.5V6h3.5" /></svg>',
  up:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M8 13V3M3.5 7.5 8 3l4.5 4.5"/></svg>',
  drive:'<svg viewBox="0 0 16 16" fill="currentColor"><path d="M2 9.5 3.8 3h8.4L14 9.5V13H2zm9.5 1.5a.8.8 0 1 0 0 1.6.8.8 0 0 0 0-1.6z"/></svg>',
  place:'<svg viewBox="0 0 16 16" fill="currentColor"><path d="M1.5 3h4.5l1.5 1.5h7V13h-13z"/></svg>',
  star:'<svg viewBox="0 0 16 16" fill="currentColor"><path d="m8 1.5 2 4.2 4.5.6-3.3 3.1.8 4.5L8 11.7l-4 2.2.8-4.5L1.5 6.3 6 5.7z"/></svg>',
};
// o: { kind:'folder'|'file', title, hint, start, ext:'.exe', needTour:true } → resolves the chosen path, or '' when cancelled
// Windows' own folder / file window, opened in front by the local server; the in-app chooser only if Windows can't open
async function choosePath(o){
  if (window.NREL_WEB?.on) return NREL_WEB.pick(o);   // web version: the browser's own folder window, files are kept in this browser
  toast(o.kind === 'file' ? 'Choose the file in the Windows window' : 'Choose the folder in the Windows window');
  try {
    const r = await fetch('api/tm/pick', { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify({ kind: o.kind, title: o.title, start: o.start || '', ext: o.ext || '' }) });
    const j = await r.json(); if (r.ok) return j.path || '';
  } catch {}
  return choosePathInApp(o);
}
function choosePathInApp(o){
  return new Promise(done => {
    const st = { dir: '', data: null, sel: '' }, el = document.createElement('div'); el.className = 'pk';
    el.innerHTML = `<div class="pk-box" role="dialog" aria-modal="true" aria-label="${esc(o.title)}"><div class="pk-hd"><h3>${esc(o.title)}</h3>${o.hint ? `<p>${esc(o.hint)}</p>` : ''}</div>
      <div class="pk-bar"><button class="pk-up" title="Up one folder" aria-label="Up one folder">${PKI.up}</button><div class="pk-crumbs"></div></div>
      <div class="pk-main"><nav class="pk-side"></nav><div class="pk-list" tabindex="0"></div></div>
      <div class="pk-ft"><div class="pk-pick"></div>${o.browse ? '' : '<button class="btn line" data-x>Cancel</button>'}<button class="btn pri" ${o.browse ? 'data-x' : 'data-ok'}>${o.browse ? 'Close' : o.kind === 'file' ? 'Select file' : 'Select folder'}</button></div></div>`;
    document.body.appendChild(el);
    const $p = q => el.querySelector(q), finish = v => { removeEventListener('keydown', key, true); el.remove(); done(v); };
    const choice = () => o.kind === 'file' ? st.sel : (st.sel || st.dir);
    const isTour = pth => pth === st.dir ? st.data?.tour : !!st.data?.dirs.find(d => d.path === pth)?.tour;
    function foot(){
      const c = choice(), ok = $p('[data-ok]'), pk = $p('.pk-pick'); let warn = ''; if (!ok) { pk.innerHTML = c ? `<b>${esc(c)}</b>` : ''; return; }
      if (o.needTour && c && !isTour(c)) warn = 'No tournament.json in this folder';
      ok.disabled = !c || !!warn;
      pk.className = 'pk-pick' + (warn ? ' warn' : '');
      pk.innerHTML = c ? (warn ? `<b>${esc(warn)}</b>` : `Selected: <b>${esc(c)}</b>`) : (o.kind === 'file' ? 'Choose a file' : '');
    }
    function draw(){
      const d = st.data; if (!d) return;
      const parts = d.path.split(/[\\/]+/).filter(Boolean); let acc = '';
      $p('.pk-crumbs').innerHTML = parts.map((x, k) => { acc = k === 0 ? x + '\\' : acc + (acc.endsWith('\\') ? '' : '\\') + x; return `${k ? '<i>›</i>' : ''}<button data-go="${esc(acc)}">${esc(x)}</button>`; }).join('');
      $p('.pk-up').disabled = !d.parent;
      const on = pth => d.path.toLowerCase() === pth.toLowerCase().replace(/\\$/, '') || d.path.toLowerCase() === pth.toLowerCase() ? ' on' : '';
      $p('.pk-side').innerHTML = `<h4>Places</h4>${d.places.map(x => `<button data-go="${esc(x.path)}" class="${on(x.path)}">${x.name === 'NREL Tournaments' ? PKI.star : PKI.place}${esc(x.name)}</button>`).join('')}
        ${d.drives.length ? '<h4>Drives</h4>' : ''}${d.drives.map(x => `<button data-go="${esc(x.path)}" class="${on(x.path)}">${PKI.drive}${esc(x.name)}</button>`).join('')}`;
      const rows = d.dirs.map(x => `<button class="pk-row${st.sel === x.path ? ' sel' : ''}" data-dir="${esc(x.path)}">${PKI.folder}<span>${esc(x.name)}</span>${x.tour ? '<em>Tournament</em>' : ''}</button>`)
        .concat(d.files.map(x => `<button class="pk-row file${st.sel === x.path ? ' sel' : ''}" data-file="${esc(x.path)}">${PKI.file}<span>${esc(x.name)}</span></button>`));
      $p('.pk-list').innerHTML = rows.length ? rows.join('') : `<div class="pk-empty">${o.kind === 'file' ? `No folders or ${esc(o.ext || '')} files here` : 'This folder is empty'}</div>`;
      foot();
    }
    async function go(pth){
      try { const r = await fetch('api/tm/ls?' + new URLSearchParams({ path: pth || '', start: o.start || '', ext: o.ext || '' })); const j = await r.json();
        if (!r.ok) { if (!st.data) { st.data = { path: '', parent: '', dirs: [], files: [], places: j.places || [], drives: j.drives || [] }; draw(); } toast(j.error || 'Cannot open that folder'); return; }
        st.data = j; st.dir = j.path; st.sel = ''; draw(); $p('.pk-list').scrollTop = 0; }
      catch { toast('Cannot read folders – is the NREL Engine server running?'); }
    }
    el.addEventListener('click', e => {
      if (e.target === el || e.target.closest('[data-x]')) return finish('');
      if (e.target.closest('[data-ok]')) return finish(choice());
      if (e.target.closest('.pk-up')) return st.data?.parent && go(st.data.parent);
      const g = e.target.closest('[data-go]'); if (g) return go(g.dataset.go);
      const r = e.target.closest('[data-dir],[data-file]'); if (r) { st.sel = r.dataset.dir || r.dataset.file; el.querySelectorAll('.pk-row').forEach(x => x.classList.toggle('sel', x === r)); foot(); }
    });
    el.addEventListener('dblclick', e => { const r = e.target.closest('[data-dir],[data-file]'); if (!r) return; if (r.dataset.dir) go(r.dataset.dir); else finish(r.dataset.file); });
    const key = e => { if (e.key === 'Escape') { e.stopPropagation(); finish(''); } else if (e.key === 'Enter' && $p('[data-ok]') && !$p('[data-ok]').disabled && document.activeElement?.tagName !== 'INPUT') { e.preventDefault(); finish(choice()); } else if (e.key === 'Backspace' && st.data?.parent) { e.preventDefault(); go(st.data.parent); } };
    addEventListener('keydown', key, true);
    go('');
  });
}
async function revealFolder(dir){
  if (window.NREL_WEB?.on) return choosePathInApp({ kind:'folder', title:'Files in this folder', hint:'In the web version, imported folders are kept in this browser.', start: dir, browse: true, ext: '*' });
  try { const r = await fetch('api/tm/reveal', { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify({ path: dir }) }); const j = await r.json();
    toast(r.ok ? 'Opened in File Explorer' : (j.error || 'Could not open the folder')); }
  catch { toast('Could not open the folder'); }
}
async function reloadTours(){ const r = await fetch('api/tm/tours', { cache:'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json(); const fresh = j.tours.filter(t => t.ok).map(mapTour);
  S.tours = [...S.tours.filter(t => !t.real), ...fresh]; }
// import: pick a tournament folder straight away, then add it
function notTourModal(pth, why){
  modal(`<h2>This folder isn't a tournament</h2>
    <p class="sub" style="margin:0">There is no <b>tournament.json</b> in <b>${esc(pth)}</b>.</p>
    <p class="sub" style="margin:10px 0 0">Choose the folder of a tournament made with NREL Engine. Tournament folders are marked in the folder picker. To start from scratch, create a new tournament.</p>
    ${why && !/tournament\.json/i.test(why) ? `<div class="errbox"><span class="eic">!</span><span>${esc(why)}</span></div>` : ''}
    <div class="mfoot"><button class="btn ghost" onclick="closeModal()">Cancel</button><span style="flex:1"></span><button class="btn line" id="ntNew">New tournament</button><button class="btn pri" id="ntAgain">Choose another folder…</button></div>`, () => {
    $('#ntNew').onclick = () => { closeModal(); newTourModal(); };
    $('#ntAgain').onclick = () => { closeModal(); addExisting(); }; });
}
async function addExisting(){
  const pth = await choosePath({ kind:'folder', title:'Import a tournament', hint:'Open the folder of a tournament made with NREL Engine. Tournament folders are marked.', start: S.paths.tours, needTour: true });
  if (!pth) return;
  if (S.sim.notTour) return notTourModal(pth);
  try { const r = await fetch('api/tm/addtour', { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify({ path: pth }) }); const j = await r.json();
    if (!r.ok) return notTourModal(pth, j.error);
    await reloadTours(); render(); toast('Tournament imported'); }
  catch (e) { toast('Could not import that folder: ' + e.message); }
}
/* ---------- missing programs / pictures: asked for where they are needed ---------- */
function needDetect(then){
  if (S.paths.det) return then();
  modal(`<h2>Can't find Detection Studio</h2>
    <p class="sub" style="margin:0 0 6px">Detection Studio reads the game screen: draft, K/D/A, gold and items. Without it there is no live data.</p>
    <p class="sub" style="margin:0">It is usually <b>rovdetect.exe</b> in <b>rovdetect\\target\\release</b> inside the NREL Engine folder. Choose it once and it is remembered.</p>
    <div class="mfoot"><button class="btn ghost" onclick="closeModal()">Not now</button><button class="btn pri" id="pkDet">Choose file…</button></div>`, () => {
    $('#pkDet').onclick = async () => { const pth = await choosePath({ kind:'file', title:'Find Detection Studio', hint:'Choose rovdetect.exe – usually in rovdetect › target › release inside the NREL Engine folder.', ext:'.exe' });
      if (!pth) return; S.paths.det = pth; closeModal(); toast('Detection Studio found – remembered for next time'); render(); then(); };
  });
}
async function pickHeroes(){ const pth = await choosePath({ kind:'folder', title:'Choose the hero picture folder', hint:'The folder with the 45x45 hero pictures.' });
  if (pth && window.NREL_WEB?.on) { await NREL_WEB.setKV('heroRoot', pth); await loadHeroes(); render(); toast(HEROES.length ? HEROES.length + ' heroes loaded' : 'No hero pictures found in that folder – choose the ASSET folder or the Pick 45x45 folder'); return; }
  if (pth) { S.paths.heroes = pth; toast('Folder chosen. Loading hero pictures from another folder is not in this prototype yet.'); } }
function heroBanner(){ return ''; }   // design prototype: no "pictures not found" warnings
function missingBanner(){ return ''; }   // design prototype: no "Detection Studio / hero pictures not found" warnings
function wireFind(){
  $$('[data-pkdet]').forEach(b => b.onclick = () => needDetect(() => {}));
  $$('[data-pkhero]').forEach(b => b.onclick = pickHeroes);
}
function openTour(i){ S.tour = S.tours[i]; S.setup = null; S.ui.gf = { team:'', pick:'', pickSide:'', ban:'', banSide:'', from:'', to:'', order:'new', page:0 }; go('dashboard'); }
function newTourModal(){ tourForm(null); }
// create (t = null) or edit a tournament: name and dates
function tourForm(t){
  const isNew = !t, d = { name: t?.name || '', start: t?.start || '2026-12-15', end: t?.end || '2027-01-31' };
  modal(`<h2>${isNew ? 'New tournament' : 'Edit tournament'}</h2>
    <div class="tf-sec"><label class="lbl">Name<input class="field" id="ntN" placeholder="Tournament name" value="${esc(d.name)}"></label></div>
    <div class="tf-grid">
      <label class="lbl">Start<input type="date" class="field" id="ntS" value="${esc(d.start)}"></label>
      <label class="lbl">End<input type="date" class="field" id="ntE" value="${esc(d.end)}"></label>
      ${isNew ? `<label class="lbl full">Save in<span class="row" style="gap:8px;flex-wrap:nowrap"><input class="field" id="ntF" value="${esc(S.paths.tours)}" style="flex:1"><button type="button" class="btn ghost sm" id="ntPick">Change…</button></span>
      <small class="sub" id="ntHint" style="text-transform:none;font-weight:400;letter-spacing:0">A folder for the tournament is made here</small></label>` : ''}
    </div>
    <div class="mfoot"><button class="btn ghost" onclick="closeModal()">Cancel</button><button class="btn pri" id="ntOk" ${d.name ? '' : 'disabled'}>${isNew ? 'Create' : 'Save'}</button></div>`, () => {
    const n = $('#ntN'), f = $('#ntF');
    const hint = () => { if ($('#ntHint')) $('#ntHint').textContent = n.value.trim() ? 'Saved to ' + f.value.replace(/\\+$/, '') + '\\' + n.value.trim() : 'A folder for the tournament is made here'; };
    n.focus(); n.oninput = () => { $('#ntOk').disabled = !n.value.trim(); hint(); };
    if (f) { f.oninput = hint; $('#ntPick').onclick = async () => { const pth = await choosePath({ kind:'folder', title:'Where should new tournaments be saved?', hint:'A folder named after the tournament is made inside the folder you choose.', start: f.value }); if (pth) { f.value = pth; hint(); } }; }
    $('#ntOk').onclick = () => {
      const name = n.value.trim(); if (!name) return;
      const look = { name, start: $('#ntS').value, end: $('#ntE').value };
      if (isNew) { S.paths.tours = f.value.replace(/\\+$/, ''); S.tours.unshift({ id: name.replace(/[^A-Za-z0-9_.-]/g,'_'), game:'ROV', folder: f.value.replace(/\\+$/, '') + '\\' + name, created: todayISO(), detProfile:DET_PROFILES[0], ovProfile:OV_PROFILES[0], db:newDb(), ...look }); closeModal(); openTour(0); toast('Tournament created'); }
      else { Object.assign(t, look); closeModal(); render(); toast('Saved'); }
    };
  });
}

/* =================================================================== dashboard */
function teamStats(){ return D().teams.map(t => { let w = 0, l = 0, k = 0, d = 0, gold = 0, n = 0; D().games.forEach(g => { const side = g.blue === t.tag ? 'blue' : g.red === t.tag ? 'red' : null; if (!side) return; n++; g.win === t.tag ? w++ : l++; g.players[side].forEach(p => { k += p.k; d += p.d; gold += p.gold; }); }); return { tag:t.tag, w, l, n, wr: n ? w/n : 0, kpg: n ? k/n : 0, dpg: n ? d/n : 0, gpg: n ? gold/n : 0 }; }); }
function playerStats(){ const m = {}; D().games.forEach(g => ['blue','red'].forEach(side => g.players[side].forEach(p => { const tag = g[side], key = tag + '|' + p.name; const r = m[key] || (m[key] = { name:p.name, tag, role:p.role, n:0, w:0, k:0, d:0, a:0, gold:0, score:0, heroes:{} }); r.n++; if (g.win === tag) r.w++; r.k += p.k; r.d += p.d; r.a += p.a; r.gold += p.gold; r.score += p.score; r.heroes[p.hero] = (r.heroes[p.hero] || 0) + 1; }))); return Object.values(m).map(r => ({ ...r, wr: r.w/r.n, kda: (r.k + r.a) / Math.max(1, r.d), avgScore: r.score/r.n, top: Object.entries(r.heroes).sort((a,b) => b[1]-a[1])[0][0] })); }
function heroStats(){ const m = {}, G = D().games.length; const H = h => m[h] || (m[h] = { hero:h, p:0, w:0, bp:0, bw:0, rp:0, rw:0, bans:0, bb:0, rb:0 });
  D().games.forEach(g => { ['blue','red'].forEach(side => { g.players[side].forEach(p => { if (!p.hero) return; const r = H(p.hero); r.p++; const won = g.win === g[side]; if (won) r.w++; if (side === 'blue') { r.bp++; if (won) r.bw++; } else { r.rp++; if (won) r.rw++; } }); g.bans[side].forEach(b => { if (!b) return; const r = H(b); r.bans++; side === 'blue' ? r.bb++ : r.rb++; }); }); });
  return Object.values(m).map(r => ({ ...r, l: r.p - r.w, wr: r.p ? r.w/r.p : 0, pt: G ? r.p/G : 0, bwr: r.bp ? r.bw/r.bp : 0, rwr: r.rp ? r.rw/r.rp : 0, pb: G ? (r.p + r.bans)/G : 0 })); }
const pct = v => Math.round(v * 100) + '%';
PAGES.dashboard = () => {
  const tab = S.ui.dashTab, q = S.ui.q.toLowerCase(), G = D().games.length;
  let body = '';
  if (!G) body = `<div class="box empty">No saved games yet. Rankings fill in after the first game is saved.<br><br><button class="btn pri" onclick="go('live')">Create a game</button></div>`;
  else if (tab === 'team') { const rows = teamStats().filter(r => r.tag.toLowerCase().includes(q)).sort((a,b) => b.wr - a.wr || b.w - a.w);
    body = `<div class="box"><table><tr><th>#</th><th>Team</th><th class="n">Games</th><th class="n">W</th><th class="n">L</th><th class="n">WR</th><th class="n">Kills/g</th><th class="n">Deaths/g</th><th class="n">Gold/g</th></tr>
      ${rows.map((r,i) => `<tr><td>${i+1}</td><td><span class="row" style="gap:8px">${ini(r.tag,24)}<b>${esc(r.tag)}</b></span></td><td class="n">${r.n}</td><td class="n">${r.w}</td><td class="n">${r.l}</td><td class="n">${r.n ? pct(r.wr) : '–'}</td><td class="n">${r.kpg.toFixed(1)}</td><td class="n">${r.dpg.toFixed(1)}</td><td class="n">${(r.gpg/1000).toFixed(1)}k</td></tr>`).join('')}</table></div>`; }
  else if (tab === 'player') { const rows = playerStats().filter(r => (r.name + r.tag).toLowerCase().includes(q)).sort((a,b) => b.avgScore - a.avgScore);
    body = `<div class="box"><table><tr><th>#</th><th>Player</th><th>Team</th><th>Role</th><th class="n">Games</th><th class="n">WR</th><th class="n">K/D/A</th><th class="n">KDA</th><th class="n">Score</th><th>Most played</th></tr>
      ${rows.map((r,i) => `<tr><td>${i+1}</td><td><b>${esc(r.name)}</b></td><td>${esc(r.tag)}</td><td class="sub">${r.role}</td><td class="n">${r.n}</td><td class="n">${pct(r.wr)}</td><td class="n">${r.k}/${r.d}/${r.a}</td><td class="n">${r.kda.toFixed(1)}</td><td class="n">${r.avgScore.toFixed(1)}</td><td><span class="row" style="gap:6px">${hc(r.top,'sm')}${esc(r.top)}</span></td></tr>`).join('')}</table></div>`; }
  else if (tab === 'hero' && !heroStats().length) body = `<div class="box empty">No heroes recorded in the saved games yet.</div>`;
  else if (S.ui.heroFull) body = heroFullTable(q);
  else { const rows = heroStats().filter(r => r.hero.toLowerCase().includes(q)).sort((a,b) => b.p - a.p || b.bans - a.bans).slice(0, 15);
    body = `<div class="box"><table><tr><th>#</th><th>Hero</th><th class="n">Picks</th><th class="n">Win rate</th><th class="n">Bans</th></tr>
      ${rows.map((r,i) => `<tr><td>${i+1}</td><td><span class="row" style="gap:8px">${hc(r.hero,'sm')}<b>${esc(r.hero)}</b></span></td><td class="n">${r.p}</td><td class="n">${r.p ? pct(r.wr) : '–'}</td><td class="n">${r.bans}</td></tr>`).join('')}</table>`;
    body += `</div>`; }
  const L = S.live, nx = nextMatch(S.tour), allS = D().series.filter(x => !x.removed), doneS = allS.filter(finished).length, tms = D().teams.filter(x => !x.removed).length;
  const sum = `<div class="dsum">
    ${L ? `<div class="dnext live"><div><small>● Live now</small><b>${esc(L.blue)}<i>vs</i>${esc(L.red)}</b><span class="sub">Game ${L.n}</span></div><button class="btn live sm" onclick="go('live')">Open controller</button></div>`
      : nx ? `<div class="dnext"><div><small>Next match</small><b>${esc(nx.a.tag)}<i>vs</i>${esc(nx.b.tag)}</b><span class="sub">${esc(nx.when)}</span></div><button class="btn pri sm" onclick="go('live')">Set up game</button></div>`
      : `<div class="dnext"><div><small>Next match</small><b style="font-size:15px;color:var(--mute)">Every match is finished</b></div><button class="btn ghost sm" onclick="go('newmatch')">+ New match</button></div>`}
    <div><small>Matches</small><b>${doneS}<em> / ${allS.length}</em></b><span class="sub">finished</span></div>
    <div><small>Games</small><b>${G}</b><span class="sub">saved</span></div>
    <div><small>Teams</small><b>${tms}</b><span class="sub">in this tournament</span></div>
  </div>`;
  $('#page').innerHTML = `<h2>Dashboard<span class="sp"></span><button class="btn ghost sm" id="exp" ${G ? '' : 'disabled'}>Export data</button></h2>${sum}
  <div class="row" style="justify-content:space-between;align-items:flex-end"><div class="tabs" style="margin-bottom:12px">${[['team','Team ranking'],['player','Player ranking'],['hero','Hero ranking']].map(([k,l]) => `<button class="tab ${tab===k?'on':''}" data-dt="${k}">${l}</button>`).join('')}</div>
  <span class="row" style="gap:8px;margin-bottom:12px;flex-wrap:nowrap">${tab === 'hero' && G ? `<label class="switch"><button class="toggle ${S.ui.heroFull ? 'on' : ''}" id="hFull" role="switch" aria-checked="${!!S.ui.heroFull}"></button> Full table</label>` : ''}<input class="search" id="dq" placeholder="Search" value="${esc(S.ui.q)}"></span></div>${body}`;
  $$('[data-dt]').forEach(b => b.onclick = () => { S.ui.dashTab = b.dataset.dt; S.ui.q = ''; render(); });
  $('#dq').oninput = e => { S.ui.q = e.target.value; const pos = e.target.selectionStart; render(); const n = $('#dq'); n.focus(); n.setSelectionRange(pos, pos); };
  $('#exp').onclick = exportDashboard;
  if ($('#hFull')) $('#hFull').onclick = () => { S.ui.heroFull = !S.ui.heroFull; render(); };
  $$('[data-sk]').forEach(th => th.onclick = () => { const k = th.dataset.sk, { key, dir } = S.ui.heroSort; S.ui.heroSort = { key:k, dir: key === k ? -dir : (k === 'hero' ? 1 : -1) }; render(); });
};
const toSec = s => { const [m, x] = String(s).split(':').map(Number); return (m || 0) * 60 + (x || 0); };
function exportDashboard(){
  const P = v => ({ v, f:'pct' }), N1 = v => ({ v: Math.round(v * 10) / 10, f:'dec' });
  const team = [['#','Team','Games','W','L','WR','Kills/g','Deaths/g','Gold/g'],
    ...teamStats().sort((a,b) => b.wr - a.wr || b.w - a.w).map((r,i) => [i+1, r.tag, r.n, r.w, r.l, P(r.wr), N1(r.kpg), N1(r.dpg), Math.round(r.gpg)])];
  const player = [['#','Player','Team','Role','Games','WR','Kills','Deaths','Assists','KDA','Score','Most played'],
    ...playerStats().sort((a,b) => b.avgScore - a.avgScore).map((r,i) => [i+1, r.name, r.tag, r.role, r.n, P(r.wr), r.k, r.d, r.a, N1(r.kda), N1(r.avgScore), r.top || ''])];
  const hero = [['#', ...HERO_COLS.map(c => c[1])],
    ...heroStats().sort((a,b) => b.p - a.p || b.bans - a.bans).map((r,i) => [i+1, ...HERO_COLS.map(([k]) => ['wr','pt','bwr','rwr'].includes(k) ? P(r[k]) : r[k])])];
  const name = (S.tour?.name || 'tournament').replace(/[\\/:*?"<>|]+/g, '_') + ' - rankings.xlsx';
  const a = document.createElement('a'); a.href = URL.createObjectURL(xlsx([['Team ranking', team], ['Player ranking', player], ['Hero ranking', hero]])); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast('Saved ' + name);
}
// small Excel (.xlsx) writer: sheets = [[name, rows]], a cell is a number, text, or { v, f:'pct'|'dec' }
function xlsx(sheets){
  const x = v => String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const col = n => { let s = ''; for (n++; n; n = (n - 1) / 26 | 0) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; };
  const cell = (c, r, ci) => {
    const ref = col(ci) + (r + 1), o = c && typeof c === 'object' ? c : { v: c }, st = r === 0 ? 1 : o.f === 'pct' ? 2 : o.f === 'dec' ? 3 : 0;
    return typeof o.v === 'number' && isFinite(o.v) ? `<c r="${ref}" s="${st}"><v>${o.v}</v></c>` : `<c r="${ref}" s="${st}" t="inlineStr"><is><t>${x(o.v ?? '')}</t></is></c>`;
  };
  const sheet = rows => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`
    + `<cols>${rows[0].map((h, i) => `<col min="${i+1}" max="${i+1}" width="${Math.min(28, Math.max(6, ...rows.map(r => String(r[i]?.v ?? r[i] ?? '').length + 2)))}" customWidth="1"/>`).join('')}</cols>`
    + `<sheetData>${rows.map((r, ri) => `<row r="${ri+1}">${r.map((c, ci) => cell(c, ri, ci)).join('')}</row>`).join('')}</sheetData></worksheet>`;
  const files = [
    ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map(([n], i) => `<sheet name="${x(n)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf/><xf fontId="1" applyFont="1"/><xf numFmtId="9" applyNumberFormat="1"/><xf numFmtId="2" applyNumberFormat="1"/></cellXfs></styleSheet>`],
    ...sheets.map(([, rows], i) => [`xl/worksheets/sheet${i+1}.xml`, sheet(rows)])
  ];
  return new Blob([zipStore(files)], { type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
// zip without compression (enough for a few small XML files)
function zipStore(files){
  const enc = new TextEncoder(), T = zipStore.t || (zipStore.t = Array.from({ length:256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }));
  const crc = b => { let c = ~0; for (const v of b) c = T[(c ^ v) & 255] ^ (c >>> 8); return ~c >>> 0; };
  const parts = [], dir = []; let off = 0;
  for (const [name, text] of files) {
    const nb = enc.encode(name), data = enc.encode(text), c = crc(data);
    const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint32(14, c, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nb.length, true);
    parts.push(h, nb, data);
    const d = new DataView(new ArrayBuffer(46)); d.setUint32(0, 0x02014b50, true); d.setUint16(4, 20, true); d.setUint16(6, 20, true); d.setUint16(8, 0x800, true); d.setUint32(16, c, true); d.setUint32(20, data.length, true); d.setUint32(24, data.length, true); d.setUint16(28, nb.length, true); d.setUint32(42, off, true);
    dir.push(d, nb); off += 30 + nb.length + data.length;
  }
  const size = dir.reduce((s, b) => s + b.byteLength, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...dir, e]);
}
const HERO_COLS = [['hero','Hero'],['p','Σ'],['w','W'],['l','L'],['wr','WR'],['pt','%T'],['bp','Blue picks'],['bwr','Blue WR'],['rp','Red picks'],['rwr','Red WR'],['bans','Bans'],['bb','Blue bans'],['rb','Red bans']];
function heroFullTable(q){
  const { key, dir } = S.ui.heroSort;
  const rows = heroStats().filter(r => r.hero.toLowerCase().includes(q)).sort((a,b) => (typeof a[key] === 'string' ? a[key].localeCompare(b[key]) : a[key] - b[key]) * dir);
  const fmt = (k, v) => ['wr','pt','bwr','rwr'].includes(k) ? pct(v) : v;
  const sum = k => rows.reduce((s, r) => s + r[k], 0);
  return `<div class="box hfull"><table><tr><th>#</th>${HERO_COLS.map(([k,l]) => `<th class="sort ${k==='hero'?'':'n'} ${k.startsWith('b')&&k!=='bans'?'cb':k.startsWith('r')?'cr':''} ${k===key?'sorted':''}" data-sk="${k}">${l}${k===key ? (dir < 0 ? ' ▼' : ' ▲') : ''}</th>`).join('')}</tr>
    ${rows.map((r,i) => `<tr><td>${i+1}</td><td><span class="row" style="gap:8px;flex-wrap:nowrap">${hc(r.hero,'sm')}<b>${esc(r.hero)}</b></span></td>${HERO_COLS.slice(1).map(([k]) => `<td class="n ${k.startsWith('b')&&k!=='bans'?'cb':k.startsWith('r')?'cr':''}">${fmt(k, r[k])}</td>`).join('')}</tr>`).join('')}
    <tr class="tot"><td></td><td>Side totals</td><td class="n">${sum('p')}</td><td></td><td></td><td></td><td></td><td class="n cb">${sum('bp')}</td><td class="n cb">${pct(sum('bw')/Math.max(1,sum('bp')))}</td><td class="n cr">${sum('rp')}</td><td class="n cr">${pct(sum('rw')/Math.max(1,sum('rp')))}</td><td class="n">${sum('bans')}</td><td class="n cb">${sum('bb')}</td><td class="n cr">${sum('rb')}</td></tr>
  </table>
  </div>`;
}

/* =================================================================== match */
PAGES.match = () => {
  $('#page').innerHTML = `<h2>Match<span class="sp"></span><button class="btn ghost sm" id="manualBtn">Add result manually</button><button class="btn pri sm" onclick="go('newmatch')">+ New match</button></h2>
  <div id="mpool"></div>`;
  $('#manualBtn').onclick = () => openManual(null);
  matchPool();
};
function filteredGames(){
  const f = S.ui.gf;
  const g = D().games.filter(x => {
    if (f.team && x.blue !== f.team && x.red !== f.team) return false;
    if (f.pick) { const sides = f.pickSide ? [f.pickSide] : ['blue','red']; if (!sides.some(sd => x.players[sd].some(p => p.hero === f.pick))) return false; }
    if (f.ban) { const sides = f.banSide ? [f.banSide] : ['blue','red']; if (!sides.some(sd => x.bans[sd].includes(f.ban))) return false; }
    if (f.from && x.date < f.from) return false; if (f.to && x.date > f.to) return false; return true; });
  return g.sort((a,b) => (a.date + a.sid + String(a.n).padStart(2)).localeCompare(b.date + b.sid + String(b.n).padStart(2)) * (f.order === 'new' ? -1 : 1));
}
// Match pool: every saved game, filtered as you change the filters
function matchPool(){
  const f = S.ui.gf, all = filteredGames(), per = 10, pages = Math.max(1, Math.ceil(all.length / per)); if (f.page >= pages) f.page = 0;
  const shown = all.slice(f.page * per, f.page * per + per), gs = D().games;
  const tags = D().teams.filter(t => !t.removed).map(t => t.tag);
  const picked = [...new Set(gs.flatMap(g => [...g.players.blue, ...g.players.red].map(p => p.hero)).filter(Boolean))].sort();
  const banned = [...new Set(gs.flatMap(g => [...g.bans.blue, ...g.bans.red]).filter(Boolean))].sort();
  const seg = (k, hero) => `<span class="seg" title="Side">${[['','Any'],['blue','Blue'],['red','Red']].map(([v,l]) => `<button type="button" class="${f[k]===v?'on':''} ${v ? v[0] : ''}" data-side="${k}" data-v="${v}">${l}</button>`).join('')}</span>`;
  const sideTxt = v => v ? ` (${v === 'blue' ? 'Blue' : 'Red'})` : '';
  const shortD = d => { const [y, m, dd] = d.split('-'); return `${+dd} ${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][m - 1]} ${y}`; };
  const chips = [
    f.team && ['team', f.team],
    f.pick && ['pick', 'Picked: ' + f.pick + sideTxt(f.pickSide)],
    f.ban && ['ban', 'Banned: ' + f.ban + sideTxt(f.banSide)],
    (f.from || f.to) && ['date', f.dateMode === '7' ? 'Last 7 days' : f.dateMode === '30' ? 'Last 30 days' : f.from && f.to ? `${shortD(f.from)} – ${shortD(f.to)}` : f.from ? 'From ' + shortD(f.from) : 'Until ' + shortD(f.to)]
  ].filter(Boolean);
  const draft = (g, sd) => { const pk = g.players[sd].map(p => p.hero).filter(Boolean), bn = g.bans[sd].filter(Boolean);
    return `<span class="draft ${sd[0]}">${pk.length || bn.length ? pk.map(h => hc(h, 'sm')).join('') + (bn.length ? '<i></i>' + bn.map(h => hc(h, 'sm ban')).join('') : '') : '<span class="no">No draft</span>'}</span>`; };
  const n = all.length, games = x => `${x} game${x === 1 ? '' : 's'}`, nPlayed = all.filter(g => g.win).length;
  const custom = f.dateMode === 'custom' || ((f.from || f.to) && !f.dateMode);
  // one row per match; filters on heroes keep only matches with a matching game
  const heroF = !!(f.pick || f.ban), byMatch = {};
  all.forEach(g => (byMatch[g.sid] = byMatch[g.sid] || []).push(g));
  const removedN = D().series.filter(x => x.removed).length;
  let ms = D().series.filter(x => S.ui.showRemoved || !x.removed).filter(x => {
    if (byMatch[x.id]) return true; if (heroF) return false;
    if (f.team && x.a !== f.team && x.b !== f.team) return false;
    const d = x.date || ''; if (f.from && d < f.from) return false; if (f.to && d > f.to) return false; return true; });
  ms.sort((a, b) => ((a.date || '') + a.id).localeCompare((b.date || '') + b.id) * (f.order === 'new' ? -1 : 1));
  const mPer = 10, mPages = Math.max(1, Math.ceil(ms.length / mPer)); if (f.page >= mPages) f.page = 0;
  const mShown = ms.slice(f.page * mPer, f.page * mPer + mPer), openM = S.ui.openM || (S.ui.openM = {});
  const plural2 = (x, w) => `${x} ${w}${x === 1 ? '' : w === 'match' ? 'es' : 's'}`;
  const status = x => S.live?.sid === x.id ? `<span class="mst live">● Live · G${S.live.n}</span>` : finished(x) ? '<span class="mst done">Finished</span>' : gamesOf(x.id).length ? '<span class="mst prog">In progress</span>' : '<span class="mst wait">Not started</span>';
  const rowsFor = x => {
    const [sa, sb] = score(x), gl = (byMatch[x.id] || []).slice().sort((a, b) => (!a.win - !b.win) || a.n - b.n), open = chips.length ? true : !!openM[x.id], live = S.live?.sid === x.id;
    return `<tr class="mr ${open ? 'open' : ''} ${x.removed ? 'removed' : ''}" data-mx="${x.id}">
      <td><span class="mx">▶</span></td>
      <td><span class="mteams"><span class="${sa < sb ? 'lose' : ''}">${ini(x.a, 24)} ${esc(x.a)}</span><span class="sc">${sa} – ${sb}</span><span class="${sb < sa ? 'lose' : ''}">${esc(x.b)} ${ini(x.b, 24)}</span></span></td>
      <td>BO${x.bo}</td><td>${niceDate(x.date)}</td><td>${status(x)}</td>
      <td><span class="mact"><button class="btn ${live ? 'live' : 'ghost'} sm" data-enter="${x.id}">${live ? 'Open controller' : 'Open'}</button><button class="btn ghost sm" data-sm="${x.id}" aria-label="More for this match">···</button></span></td></tr>`
      + (open ? (gl.length ? gl.map(g => `<tr class="gr" data-game="${g.id}"><td>${gameLabel(g)}</td><td colspan="2"><span class="row" style="gap:10px;flex-wrap:nowrap">${draft(g, 'blue')}<span class="dvs">vs</span>${draft(g, 'red')}</span></td>
          <td>${g.win ? `<b>${esc(g.win)}</b> won` : '<span class="sub">Not counted</span>'}</td><td>${g.dur && g.dur !== '00:00' ? esc(g.dur) : '<span class="sub">—</span>'}</td><td></td></tr>`).join('')
        : `<tr class="gx"><td colspan="6">No games played yet</td></tr>`) : '');
  };
  $('#mpool').innerHTML = `
  <div class="frow">
    <select class="field" id="fT" aria-label="Team">${opts(tags, f.team, 'All teams')}</select>
    <span class="fgrp"><select class="field" id="fP" aria-label="Picked hero">${opts(picked, f.pick, 'Any picked hero')}</select>${f.pick ? seg('pickSide', f.pick) : ''}</span>
    <span class="fgrp"><select class="field" id="fB" aria-label="Banned hero">${opts(banned, f.ban, 'Any banned hero')}</select>${f.ban ? seg('banSide', f.ban) : ''}</span>
    <span class="fgrp"><select class="field" id="fD" aria-label="Date"><option value="">Any date</option><option value="7" ${f.dateMode==='7'?'selected':''}>Last 7 days</option><option value="30" ${f.dateMode==='30'?'selected':''}>Last 30 days</option><option value="custom" ${custom?'selected':''}>Custom range…</option></select>
      ${custom ? `<input type="date" class="field" id="fF" value="${f.from}" aria-label="From"${f.to ? ` max="${f.to}"` : ''}><span class="sub">–</span><input type="date" class="field" id="fTo" value="${f.to}" aria-label="To"${f.from ? ` min="${f.from}"` : ''}>` : ''}</span>
    ${chips.length ? '<button class="btn txt fclear" id="fClr">Clear all</button>' : ''}
    <span style="flex:1"></span><button class="btn line sm" id="fExp" ${n ? '' : 'disabled'} title="Save the games in this list as an Excel file">Export</button>
  </div>
  ${chips.length ? `<div class="chips2">${chips.map(([k, t]) => `<span class="chip2">${esc(t)}<button data-unf="${k}" aria-label="Remove ${esc(t)}">✕</button></span>`).join('')}</div>` : ''}
  ${mShown.length ? `<div class="box" style="padding:0;overflow:auto"><table class="ptable"><tr><th style="width:28px"></th><th>${plural2(ms.length, 'match')} · ${games(nPlayed)}</th><th>Format</th><th class="sortable" id="fSort" title="Change order">Date ${f.order === 'new' ? '▼' : '▲'}</th><th>Status</th><th></th></tr>
    ${mShown.map(rowsFor).join('')}</table></div>`
    : `<div class="box empty">${D().series.length ? 'No matches match these filters.' : 'No matches yet.<br><br><button class="btn pri" onclick="go(\'newmatch\')">+ New match</button>'}</div>`}
  <div class="pfoot">${removedN ? `<label class="switch"><button class="toggle ${S.ui.showRemoved ? 'on' : ''}" id="shR"></button> Show removed (${removedN})</label>` : ''}<span style="flex:1"></span>
  ${mPages > 1 ? `<div class="pager" style="margin:0"><button id="pgPrev" ${f.page ? '' : 'disabled'} style="padding:0 10px">Previous</button>${Array.from({ length: mPages }, (_, i) => `<button class="${i===f.page?'on':''}" data-pgn="${i}">${i+1}</button>`).join('')}<button id="pgNext" ${f.page < mPages - 1 ? '' : 'disabled'} style="padding:0 10px">Next</button></div>` : ''}</div>`;
  $$('#mpool tr.mr').forEach(r => r.onclick = e => { if (e.target.closest('button')) return; const id = r.dataset.mx; openM[id] = !openM[id]; matchPool(); });
  $$('#mpool [data-enter]').forEach(b => b.onclick = () => S.live?.sid === b.dataset.enter ? go('live') : go('matchdetail', b.dataset.enter));
  $$('#mpool [data-sm]').forEach(b => b.onclick = e => { e.stopPropagation(); const x = ser(b.dataset.sm); pop(b, x.removed
    ? [{ label:'Restore match', run: () => { x.removed = false; render(); toast('Match restored'); } }]
    : [{ label:'Remove match', danger:true, run: () => confirmBox('Remove this match?', `It is hidden from the list. Its ${gamesOf(x.id).length} games stay in the rankings.`, 'Remove', () => { x.removed = true; render(); toast('Match removed – games kept'); }) }], { right:true }); });
  const shR = $('#shR'); if (shR) shR.onclick = () => { S.ui.showRemoved = !S.ui.showRemoved; matchPool(); };
  const redo = () => { f.page = 0; matchPool(); };
  const bind = (id, k, also) => $(id).onchange = e => { f[k] = e.target.value; if (also && !f[k]) f[also] = ''; redo(); };
  bind('#fT','team'); bind('#fP','pick','pickSide'); bind('#fB','ban','banSide');
  if ($('#fF')) { $('#fF').onchange = e => { f.from = e.target.value; f.dateMode = 'custom'; redo(); }; $('#fTo').onchange = e => { f.to = e.target.value; f.dateMode = 'custom'; redo(); }; }
  $('#fD').onchange = e => { const v = e.target.value; f.dateMode = v;
    if (v === '7' || v === '30') { const d = new Date(); f.to = d.toISOString().slice(0, 10); d.setDate(d.getDate() - (+v - 1)); f.from = d.toISOString().slice(0, 10); }
    else if (v === '') { f.from = f.to = ''; }
    redo(); };
  $$('#mpool [data-side]').forEach(b => b.onclick = () => { f[b.dataset.side] = b.dataset.v; redo(); });
  $$('#mpool [data-unf]').forEach(b => b.onclick = () => { const k = b.dataset.unf;
    if (k === 'team') f.team = ''; if (k === 'pick') f.pick = f.pickSide = ''; if (k === 'ban') f.ban = f.banSide = ''; if (k === 'date') { f.from = f.to = ''; f.dateMode = ''; } redo(); });
  if ($('#fClr')) $('#fClr').onclick = () => { S.ui.gf = { team:'', pick:'', pickSide:'', ban:'', banSide:'', from:'', to:'', dateMode:'', order:f.order, page:0 }; matchPool(); };
  if ($('#fSort')) $('#fSort').onclick = () => { f.order = f.order === 'new' ? 'old' : 'new'; redo(); };
  $$('[data-pgn]').forEach(b => b.onclick = () => { f.page = +b.dataset.pgn; matchPool(); });
  if ($('#pgPrev')) { $('#pgPrev').onclick = () => { f.page--; matchPool(); }; $('#pgNext').onclick = () => { f.page++; matchPool(); }; }
  $$('#mpool [data-game]').forEach(r => r.onclick = () => { S.ui.backTo = 'match'; go('game', r.dataset.game); });
  $('#fExp').onclick = () => {
    const rows = [['Date','Match','Game','Blue side','Blue picks','Blue bans','Red side','Red picks','Red bans','Winner','Duration'],
      ...all.map(g => { const s = ser(g.sid); return [dmy(g.date), s ? `${s.a} vs ${s.b} (BO${s.bo})` : '', g.n, g.blue, g.players.blue.map(p => p.hero).filter(Boolean).join(', '), g.bans.blue.filter(Boolean).join(', '),
        g.red, g.players.red.map(p => p.hero).filter(Boolean).join(', '), g.bans.red.filter(Boolean).join(', '), g.win || '', g.dur || '']; })];
    const name = (S.tour?.name || 'tournament').replace(/[\\/:*?"<>|]+/g, '_') + ' - match pool.xlsx';
    const a = document.createElement('a'); a.href = URL.createObjectURL(xlsx([['Match pool', rows]])); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('Saved ' + name);
  };
}
PAGES.newmatch = () => {
  const tags = D().teams.filter(t => !t.removed).map(t => t.tag);
  $('#page').innerHTML = `<h2>Create match</h2>
  ${tags.length < 2 ? `<div class="box empty">Add at least two teams first.<br><br><button class="btn pri" onclick="go('teams')">Go to Teams</button></div>` : `
  <div class="box" style="max-width:640px">
    <div class="row" style="gap:20px;align-items:flex-end">
      <label class="lbl">Team A<span class="tpick"><span id="cAi">${ini(tags[0], 34)}</span><select class="field" id="cA" style="width:200px">${tOpts(tags, tags[0])}</select></span></label><b style="padding-bottom:8px">VS</b>
      <label class="lbl">Team B<span class="tpick"><span id="cBi">${ini(tags[1], 34)}</span><select class="field" id="cB" style="width:200px">${tOpts(tags, tags[1])}</select></span></label>
    </div>
    <div class="row" style="margin-top:18px;gap:20px">
      <label class="lbl">Best of<select class="field" id="cBo"><option>1</option><option selected>3</option><option>5</option><option>7</option></select></label>
      <label class="lbl">Start date<span class="row" style="gap:10px;flex-wrap:nowrap"><input type="date" class="field" id="cD" value="2026-12-09"><span class="sub" id="cDn">${niceDate('2026-12-09')}</span></span></label>
    </div>
    <p class="sub" id="cWarn" style="color:var(--red);min-height:18px;margin:12px 0 0"></p>
    <div class="row" style="margin-top:8px"><button class="btn pri lg" id="cGo">Create &amp; set up game 1</button><button class="btn ghost" id="cOnly">Create only</button></div>
  </div>`}`;
  if (tags.length < 2) return;
  const dupe = () => D().series.find(x => !x.removed && matchKey(x) === matchKey({ a:$('#cA').value, b:$('#cB').value, date:$('#cD').value, bo:+$('#cBo').value }));
  const chk = () => { const same = $('#cA').value === $('#cB').value, d = !same && dupe();
    $('#cWarn').textContent = same ? 'Choose two different teams.' : d ? 'This match already exists. Create opens it instead of making a second one.' : '';
    $('#cGo').disabled = $('#cOnly').disabled = same; };
  $('#cBo').onchange = $('#cD').onchange = () => { $('#cDn').textContent = niceDate($('#cD').value); chk(); };
  $('#cA').onchange = $('#cB').onchange = () => { $('#cAi').innerHTML = ini($('#cA').value, 34); $('#cBi').innerHTML = ini($('#cB').value, 34); chk(); };
  $('#cD').oninput = () => { $('#cDn').textContent = niceDate($('#cD').value); };
  const make = () => { const d = dupe(); if (d) return d; const s = { id:'m' + Date.now().toString(36), a:$('#cA').value, b:$('#cB').value, bo:+$('#cBo').value, date:$('#cD').value, removed:false }; D().series.unshift(s); return s; };
  $('#cOnly').onclick = () => { const s = make(); toast('Match created'); go('matchdetail', s.id); };
  $('#cGo').onclick = () => { const s = make(); setupGame(s.id); };
};
PAGES.matchdetail = () => {
  const s = ser(S.detail) || D().series[0]; if (!s) return go('match'); S.detail = s.id;
  const [a,b] = score(s), done = finished(s), next = nextN(s.id), live = S.live?.sid === s.id, played = playedOf(s.id).length, need = Math.ceil(s.bo / 2);
  const st = live ? `<span class="mst live">● Live · Game ${S.live.n}</span>` : done ? '<span class="mst done">Finished</span>' : played ? '<span class="mst prog">In progress</span>' : '<span class="mst wait">Not started</span>';
  const acts = live ? `<button class="btn live" onclick="go('live')">● Open controller</button>`
    : done ? '' : `<button class="btn ghost sm" id="addM">Add game by hand</button><button class="btn pri" id="sg" ${S.live ? 'disabled title="Another game is live"' : ''}>Set up game ${next} ›</button>`;
  const gl = gamesOf(s.id).slice().sort((x, y) => (!x.win - !y.win) || x.n - y.n);
  $('#page').innerHTML = `<h2>${esc(s.a)} vs ${esc(s.b)} ${st}<span class="sp"></span>${acts}<button class="btn ghost sm" id="mdMore" aria-label="More for this match" aria-haspopup="menu">···</button></h2>
  <div class="sb">
    <div class="sb-t ${a < b && done ? 'lose' : ''}">${ini(s.a, 52)}<b>${esc(s.a)}</b></div>
    <div class="sb-s">${a}<i>–</i>${b}</div>
    <div class="sb-t r ${b < a && done ? 'lose' : ''}"><b>${esc(s.b)}</b>${ini(s.b, 52)}</div>
  </div>
  <div class="sb-meta">BO${s.bo} · First to ${need} win${need === 1 ? '' : 's'} · ${niceDate(s.date) || 'No date'}</div>
  <h3 style="margin-top:26px">Games</h3>
  ${gl.length ? `<div class="box" style="padding:0;overflow:auto"><table class="ptable"><tr><th>Game</th><th>Blue</th><th>Red</th><th>Draft</th><th>Winner</th><th>Time</th></tr>
    ${gl.map(g => `<tr class="pr" data-game="${g.id}"><td>${g.win ? 'Game ' + g.n : '<span class="sub">Unfinished</span>'}</td><td class="tblue"><b>${esc(g.blue)}</b></td><td class="tred"><b>${esc(g.red)}</b></td>
      <td><span class="chips">${[...g.players.blue, ...g.players.red].map(p => p.hero).filter(Boolean).map(h => hc(h,'sm')).join('') || '<span class="sub">No draft</span>'}</span></td>
      <td>${g.win ? `<b>${esc(g.win)}</b> won` : '<span class="sub">Not counted</span>'} ${g.edited ? '<span class="tag hand">edited</span>' : ''}</td><td>${g.dur && g.dur !== '00:00' ? esc(g.dur) : '<span class="sub">—</span>'}</td></tr>`).join('')}</table></div>`
    : '<p class="sub" style="margin:0">No games played yet.</p>'}`;
  const sg = $('#sg'); if (sg) sg.onclick = () => setupGame(s.id);
  const am = $('#addM'); if (am) am.onclick = () => openManual(null, s.id);
  $('#mdMore').onclick = e => { e.stopPropagation(); pop($('#mdMore'), [
    { label:'Edit match', icon:'edit', run: () => editMatch(s) },
    { label: s.removed ? 'Restore match' : 'Remove match', danger: !s.removed, run: () => s.removed
      ? (s.removed = false, render(), toast('Match restored'))
      : confirmBox('Remove this match?', `It is hidden from the list. Its ${gamesOf(s.id).length} games stay in the rankings.`, 'Remove', () => { s.removed = true; go('match'); toast('Match removed – games kept'); }) }], { right:true }); };
  $$('[data-game]').forEach(r => r.onclick = () => { S.ui.backTo = 'matchdetail'; go('game', r.dataset.game); });
};
// format can change only before the first game is played; the date can always change
function editMatch(s){
  const played = playedOf(s.id).length;
  modal(`<h2>Edit match</h2><div class="form" style="grid-template-columns:1fr 1fr">
    <label class="lbl">Best of<select class="field" id="emBo" ${played ? 'disabled' : ''}>${[1,3,5,7].map(n => `<option value="${n}" ${n === s.bo ? 'selected' : ''}>BO${n} · first to ${Math.ceil(n/2)}</option>`).join('')}</select></label>
    <label class="lbl">Date<input type="date" class="field" id="emD" value="${esc(s.date)}"></label></div>
    ${played ? `<p class="sub" style="margin:12px 0 0">The format is locked because ${played} game${played === 1 ? ' has' : 's have'} been played.</p>` : ''}
    <div class="mfoot"><button class="btn ghost" onclick="closeModal()">Cancel</button><button class="btn pri" id="emOk">Save</button></div>`, () => {
    $('#emOk').onclick = () => { if (!played) s.bo = +$('#emBo').value; s.date = $('#emD').value; closeModal(); render(); toast('Match saved'); };
  });
}

/* game detail */
PAGES.game = () => {
  const g = D().games.find(x => x.id === S.detail); if (!g) return go('match'); const s = ser(g.sid);
  const all = [...g.players.blue, ...g.players.red], hasSpell = all.some(p => p.spell), hasEnch = all.some(p => p.ench);
  const side = sd => `<div class="box gside ${g.win === g[sd] ? 'won' : ''}"><div class="gside-h"><h3 class="${sd==='blue'?'tblue':'tred'}">${sd} · ${esc(g[sd])}</h3>${g.win === g[sd] ? '<span class="tag win">Won</span>' : ''}
      <span class="sp"></span><span class="sub">Bans</span><span class="row" style="gap:4px;flex-wrap:nowrap">${g.bans[sd].map(b => hc(b,'sm ban')).join('')}</span></div>
    <table class="ptable"><tr><th></th><th>Player</th><th>Hero</th><th class="n">K/D/A</th><th class="n">Gold</th><th class="n">Score</th>${hasSpell ? '<th>Spell</th>' : ''}${hasEnch ? '<th>Ench.</th>' : ''}<th>Items</th></tr>
    ${g.players[sd].map(p => `<tr><td class="sub">${roleL(p.role)}</td><td><b>${esc(p.name)}</b></td><td><span class="row" style="gap:6px;flex-wrap:nowrap">${hc(p.hero,'sm')}${esc(p.hero)}</span></td><td class="n">${p.k}/${p.d}/${p.a}</td><td class="n">${(p.gold/1000).toFixed(1)}k</td><td class="n">${p.score}</td>${hasSpell ? `<td>${esc(p.spell)}</td>` : ''}${hasEnch ? `<td>${esc(p.ench)}</td>` : ''}<td><span class="chips">${p.items.map(itm).join('')}</span></td></tr>`).join('')}</table></div>`;
  $('#page').innerHTML = `<h2>${esc(s.a)} vs ${esc(s.b)} · ${gameLabel(g)} ${g.edited ? '<span class="tag hand">edited by hand</span>' : ''}<span class="sp"></span><button class="btn ghost sm" id="editAll">Edit all fields</button><button class="btn ghost sm" id="gMore" aria-label="More for this game" aria-haspopup="menu">···</button></h2>
  <p class="gsum">${g.win ? `<b>${esc(g.win)}</b> won` : '<span class="sub">No result</span>'}<i>·</i>${g.dur && g.dur !== '00:00' ? esc(g.dur) : '—'}<i>·</i>${niceDate(g.date) || niceDate(g.date)}<i>·</i>BO${s.bo}</p>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(560px,1fr))">${side('blue')}${side('red')}</div>`;
  $('#editAll').onclick = () => openManual(g);
  $('#gMore').onclick = e => { e.stopPropagation(); pop($('#gMore'), [{ label:'Delete game', danger:true, run: () => confirmBox('Delete this game?', `${gameLabel(g)} of ${esc(s.a)} vs ${esc(s.b)} is deleted for good. Rankings change.`, 'Delete', () => { D().games.splice(D().games.indexOf(g), 1); toast('Game deleted'); go('matchdetail', s.id); }) }], { right:true }); };
};

/* manual data entry */
function openManual(g, sid){
  if (g) S.form = { ...JSON.parse(JSON.stringify(g)), from:'game', gameId:g.id };
  else { const s = ser(sid) || D().series.find(x => !finished(x)) || D().series[0];
    const blank = tag => ROLES.map((r, i) => ({ role:r, name: team(tag)?.members[i]?.ign || '', hero:'', k:0, d:0, a:0, gold:0, score:0, spell:'', ench:'', items:['','','','','',''] }));
    S.form = s ? { id:null, sid:s.id, n: nextN(s.id), blue:s.a, red:s.b, win:'', dur:'00:00', date:s.date, edited:true, bans:{ blue:['','','',''], red:['','','',''] }, players:{ blue:blank(s.a), red:blank(s.b) }, from:'new' } : null; }
  go('manual', S.detail);
}
PAGES.manual = () => {
  const F = S.form;
  if (!F) { $('#page').innerHTML = `<h2>Add result manually</h2><div class="box empty">Create a match first.<br><br><button class="btn pri" onclick="go('newmatch')">+ New match</button></div>`; return; }
  const s = ser(F.sid);
  const prow = (sd, p, i) => `<tr>
    <td class="role"><select class="field sm" data-f="${sd}.${i}.role">${roleOpts(p.role)}</select></td>
    <td><input class="field sm" data-f="${sd}.${i}.name" value="${esc(p.name)}" style="width:110px"></td>
    <td><span class="pickf"><span data-ic>${hc(p.hero, 'sm')}</span><input class="field sm" data-f="${sd}.${i}.hero" list="dlHero" value="${esc(p.hero)}" placeholder="Search hero" autocomplete="off"></span></td>
    <td class="k"><input class="field sm" data-f="${sd}.${i}.k" value="${p.k}"></td><td class="k"><input class="field sm" data-f="${sd}.${i}.d" value="${p.d}"></td><td class="k"><input class="field sm" data-f="${sd}.${i}.a" value="${p.a}"></td>
    <td class="g"><input class="field sm" data-f="${sd}.${i}.gold" value="${p.gold}"></td><td class="k"><input class="field sm" data-f="${sd}.${i}.score" value="${p.score}"></td>
    <td><select class="field sm" data-f="${sd}.${i}.spell">${opts(SPELLS, p.spell, '—')}</select></td>
    <td><select class="field sm" data-f="${sd}.${i}.ench">${opts(ENCH, p.ench, '—')}</select></td>
    <td><div class="items">${p.items.map((it, j) => `<input class="field sm" data-f="${sd}.${i}.items.${j}" list="dlItem" value="${esc(it)}" placeholder="Item ${j + 1}" autocomplete="off" title="${esc(it)}">`).join('')}</div></td></tr>`;
  const sideBox = sd => `<div class="box" style="overflow:auto"><div class="row" style="justify-content:space-between"><h3 class="${sd==='blue'?'tblue':'tred'}" style="margin:0">${sd} · ${esc(F[sd])}</h3>
      <div class="bans"><span class="sub">Bans</span>${F.bans[sd].map((b, j) => `<span class="pickf"><span data-ic>${hc(b, 'sm ban')}</span><input class="field sm" data-f="bans.${sd}.${j}" list="dlHero" value="${esc(b)}" placeholder="Ban ${j + 1}" autocomplete="off"></span>`).join('')}</div></div>
    <table class="ptable" style="margin-top:10px"><tr><th>Role</th><th>Name</th><th>Hero</th><th>K</th><th>D</th><th>A</th><th>Gold</th><th>Score</th><th>Spell</th><th>Ench.</th><th>Items</th></tr>${F.players[sd].map((p, i) => prow(sd, p, i)).join('')}</table></div>`;
  const openS = D().series;
  $('#page').innerHTML = `<div class="mform"><h2>${F.from === 'game' ? 'Edit all fields' : 'Add result manually'}</h2>
  <div class="box" style="margin-bottom:16px"><div class="row" style="gap:20px;align-items:flex-end">
    ${F.from === 'game' ? (() => { const m = ser(F.sid); return `<div class="lbl" title="This game belongs to this match. It cannot be moved.">Match<span class="locked"><svg viewBox="0 0 16 16" width="11" height="11" fill="currentColor" style="opacity:.6"><path d="M4.5 7V5a3.5 3.5 0 0 1 7 0v2H13v8H3V7zm1.6 0h3.8V5a1.9 1.9 0 0 0-3.8 0z"/></svg>${m ? `${esc(m.a)} vs ${esc(m.b)} · BO${m.bo}` : '—'}</span></div>`; })()
      : `<label class="lbl">Match<select class="field sm" id="mfS">${openS.map(x => `<option value="${x.id}" ${x.id===F.sid?'selected':''}>${esc(x.a)} vs ${esc(x.b)} · BO${x.bo}</option>`).join('')}</select></label>`}
    <div class="lbl" title="Numbered automatically">Game<span class="locked"><svg viewBox="0 0 16 16" width="11" height="11" fill="currentColor" style="opacity:.6"><path d="M4.5 7V5a3.5 3.5 0 0 1 7 0v2H13v8H3V7zm1.6 0h3.8V5a1.9 1.9 0 0 0-3.8 0z"/></svg>${F.n}</span></div>
    <div class="lbl">Sides<div class="sides" style="width:300px"><div class="side-b">BLUE ${esc(F.blue)}</div><button class="btn sm" id="mfSwap" title="Swap everything">⇄</button><div class="side-r">RED ${esc(F.red)}</div></div></div>
    ${F.from === 'game'
      ? `<div class="lbl" title="Read from the game. It cannot be changed here.">Winner<span class="locked"><svg viewBox="0 0 16 16" width="11" height="11" fill="currentColor" style="opacity:.6"><path d="M4.5 7V5a3.5 3.5 0 0 1 7 0v2H13v8H3V7zm1.6 0h3.8V5a1.9 1.9 0 0 0-3.8 0z"/></svg>${esc(F.win || '—')}</span></div>
    <div class="lbl" title="Read from the game. It cannot be changed here.">Duration<span class="locked"><svg viewBox="0 0 16 16" width="11" height="11" fill="currentColor" style="opacity:.6"><path d="M4.5 7V5a3.5 3.5 0 0 1 7 0v2H13v8H3V7zm1.6 0h3.8V5a1.9 1.9 0 0 0-3.8 0z"/></svg>${esc(F.dur)}</span></div>`
      : `<label class="lbl">Winner<select class="field sm" id="mfW">${opts([F.blue, F.red], F.win, 'Choose…')}</select></label>
    <label class="lbl">Duration<input class="field sm" id="mfD" value="${esc(F.dur)}" style="width:70px"></label>`}
    <label class="lbl">Date<input type="date" class="field sm" id="mfDate" value="${F.date}"></label>
  </div></div>
  <div class="grid">${sideBox('blue')}${sideBox('red')}</div>
  <div class="savebar dirty"><span class="sbt">${F.from === 'game' ? 'Changes mark this game "edited by hand"' : 'Not saved yet'}</span><button class="btn ghost sm" id="mfCancel">Cancel</button><button class="btn pri sm" id="mfSave">Save game</button></div>
  <datalist id="dlHero">${HEROES.map(h => `<option value="${esc(h)}">`).join('')}</datalist><datalist id="dlItem">${ITEMS.map(h => `<option value="${esc(h)}">`).join('')}</datalist></div>`;
  $$('[data-f]').forEach(el => el.onchange = () => { const path = el.dataset.f.split('.'); let o = path[0] === 'bans' ? F.bans : F.players; const keys = path[0] === 'bans' ? path.slice(1) : path; for (let i = 0; i < keys.length - 1; i++) o = o[keys[i]]; const last = keys[keys.length - 1];
    if (el.list) { const v = el.value.trim(), hit = [...el.list.options].map(x => x.value).find(x => x.toLowerCase() === v.toLowerCase());
      if (v && !hit && el.list.options.length) { toast(`"${v}" is not in the ${el.list.id === 'dlItem' ? 'item' : 'hero'} list`); el.value = o[last] || ''; return; }
      el.value = o[last] = hit || v; el.title = el.value; const ic = el.parentNode.querySelector('[data-ic]'); if (ic) ic.innerHTML = hc(el.value, path[0] === 'bans' ? 'sm ban' : 'sm'); return; }
    o[last] = ['k','d','a','gold'].includes(last) ? (parseInt(el.value) || 0) : last === 'score' ? (parseFloat(el.value) || 0) : el.value; });
  if ($('#mfS')) $('#mfS').onchange = e => { openManual(null, e.target.value); };
  $('#mfSwap').onclick = () => { [F.blue, F.red] = [F.red, F.blue]; [F.players.blue, F.players.red] = [F.players.red, F.players.blue]; [F.bans.blue, F.bans.red] = [F.bans.red, F.bans.blue]; render(); };
  if ($('#mfW')) { $('#mfW').onchange = e => F.win = e.target.value; $('#mfD').onchange = e => F.dur = e.target.value; } $('#mfDate').onchange = e => F.date = e.target.value;
  $('#mfCancel').onclick = () => F.from === 'game' ? go('game', F.gameId) : go('match');
  $('#mfSave').onclick = () => {
    if (!F.win) return toast('Choose the winner');
    const { from, gameId, ...g } = F; g.edited = true;
    if (from === 'game') { const i = D().games.findIndex(x => x.id === gameId); D().games[i] = { ...g, id: gameId }; toast('Game updated – marked "edited by hand"'); go('game', gameId); }
    else { const open = g.win && gamesOf(g.sid).find(x => !x.win); if (open) { Object.assign(open, g, { id: open.id }); } else { g.id = 'g' + (++D().gid); D().games.push(g); } toast(`Game ${g.n} saved`); go('matchdetail', g.sid); }
  };
};

/* =================================================================== player team */
PAGES.teams = () => {
  const list = D().teams.filter(t => S.ui.showRemovedTeams || !t.removed), removedN = D().teams.filter(t => t.removed).length;
  $('#page').innerHTML = `<h2>Teams<span class="sp"></span><button class="btn line sm" id="tImpAll" title="Paste teams and players from Excel or Google Sheets">Import teams…</button>${removedN ? `<label class="switch" style="text-transform:none;font-size:13px;font-weight:600"><button class="toggle ${S.ui.showRemovedTeams?'on':''}" id="shRT"></button> Show removed (${removedN})</label>` : ''}</h2>
  <div class="row" style="gap:16px">
    <button class="tcard add" id="addT"><span class="pl">+</span><b>New team</b></button>
    ${list.map(t => `<div class="tcard ${t.removed?'removed':''}"><button class="more" data-tmore="${esc(t.tag)}" aria-label="More">···</button>
      <button style="all:unset;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:10px" data-team="${esc(t.tag)}">${ini(t.tag,80)}${esc(t.name || t.tag)}<span class="sub">${t.name && t.name !== t.tag ? esc(t.tag) + ' · ' : ''}${t.members.filter(m => !m.squad || m.squad === 'main').length} players</span>${t.removed ? '<span class="tag off">Removed</span>' : ''}</button></div>`).join('')}
    </div>`;
  const sh = $('#shRT'); if (sh) sh.onclick = () => { S.ui.showRemovedTeams = !S.ui.showRemovedTeams; render(); };
  $('#tImpAll').onclick = () => openTeamImport(null, render);
  $$('[data-team]').forEach(b => b.onclick = () => { S.ui.member = 0; go('teamdetail', b.dataset.team); });
  $$('[data-tmore]').forEach(b => b.onclick = e => { e.stopPropagation(); const t = team(b.dataset.tmore); pop(b, t.removed
    ? [{ label:'Restore', run: () => { t.removed = false; render(); toast(t.tag + ' restored'); } }]
    : [{ label:'Remove', danger:true, run: () => confirmBox('Remove team?', `<b>${esc(t.tag)}</b> stays in old games but can't be chosen for new matches. You can restore it.`, 'Remove', () => { t.removed = true; render(); toast(t.tag + ' removed'); }) }]); });
  $('#addT').onclick = () => { S.tdraft = { isNew:true, of:null, t:{ tag:'', id:'', name:'', color:`hsl(${hue('t' + Date.now())} 30% 35%)`, logo:'', removed:false, members:[] } }; go('teamdetail', NEW_TEAM); };
};
const SQUADS = [['main', 'Main players', 'Add player', 'Main player'], ['sub', 'Substitutes', 'Add substitute', 'Substitute'], ['coach', 'Coach', 'Add coach', 'Coach']];
const sortSquad = t => { const o = { main:0, sub:1, coach:2 }; t.members.sort((a, b) => (o[a.squad || 'main'] ?? 0) - (o[b.squad || 'main'] ?? 0)); };
/* paste teams and players from a spreadsheet; into: a team (its page) or null (the Teams page, Team column used) */
const POS_ALIAS = { top:'top', dsl:'top', clash:'top', 'clash lane':'top', 'dark slayer':'top', jungle:'jungle', jg:'jungle', jung:'jungle', jungler:'jungle', mid:'mid', middle:'mid', 'mid lane':'mid',
  bot:'bot', adc:'bot', carry:'bot', abyssal:'bot', 'abyssal dragon':'bot', 'farm lane':'bot', support:'support', sup:'support', supp:'support', roam:'support', roamer:'support' };
const SQ_ALIAS = { main:'main', 'main player':'main', starter:'main', player:'main', '':'main', sub:'sub', substitute:'sub', reserve:'sub', bench:'sub', coach:'coach', 'head coach':'coach', analyst:'coach' };
const TEAM_SAMPLE = `Team ID\tTeam name\tIn-game name\tReal name\tPosition\tRole
DRG\tDragon Gate\tRaiden\tSomchai K.\tTop\tMain player
DRG\tDragon Gate\tFang\tAnan P.\tJungle\tMain player
DRG\tDragon Gate\tLuna\tKanya S.\tMid\tMain player
DRG\tDragon Gate\tArrow\tNiran T.\tADC\tMain player
DRG\tDragon Gate\tShield\tPiti W.\tSupport\tMain player
DRG\tDragon Gate\tEcho\tWit C.\tMid\tSubstitute
DRG\tDragon Gate\tMaster Ton\tTon R.\t\tCoach
BAC\tBacon Time\tNova\tNattapong S.\tTop\tMain player
BAC\tBacon Time\tRook\tChai M.\tJg\tSub`;
function parseSheet(text){
  const lines = text.replace(/\r/g, '').split('\n').filter(l => l.trim());
  const split = l => l.includes('\t') ? l.split('\t') : (l.match(/("([^"]|"")*"|[^,]*)(,|$)/g) || []).map(c => c.replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"')).slice(0, -1);
  return lines.map(l => split(l).map(c => c.trim()));
}
/* ---------- reading files chosen or dropped in the browser (rows: .xlsx / .csv / .txt, photos: images) ---------- */
const IMG_RE = /\.(png|jpe?g|webp)$/i, SHEET_RE = /\.(xlsx|csv|tsv|txt)$/i;
function pickFiles(o){ return new Promise(res => { const i = document.createElement('input'); i.type = 'file'; Object.assign(i, o);
  if (o.folder) i.webkitdirectory = true; i.onchange = () => res([...i.files]); i.click(); }); }
async function droppedFiles(e){ const out = [], items = [...(e.dataTransfer.items || [])].map(it => it.webkitGetAsEntry && it.webkitGetAsEntry()).filter(Boolean);
  if (!items.length) return [...e.dataTransfer.files];
  const fileOf = en => new Promise(r => en.file(r, () => r(null)));
  const dirOf = en => new Promise(r => { const rd = en.createReader(), all = []; const next = () => rd.readEntries(b => { if (!b.length) return r(all); all.push(...b); next(); }, () => r(all)); next(); });
  for (const en of items) { if (en.isFile) out.push(await fileOf(en)); else if (en.isDirectory) for (const c of await dirOf(en)) if (c.isFile) out.push(await fileOf(c)); }
  return out.filter(Boolean); }
async function readXlsx(file){
  const b = new Uint8Array(await file.arrayBuffer()), v = new DataView(b.buffer), dec = new TextDecoder();
  let e = b.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('not an Excel file');
  const files = {}; let q = v.getUint32(e + 16, true);
  for (let i = 0, n = v.getUint16(e + 10, true); i < n; i++) { const nl = v.getUint16(q + 28, true);
    files[dec.decode(b.subarray(q + 46, q + 46 + nl))] = { method: v.getUint16(q + 10, true), size: v.getUint32(q + 20, true), off: v.getUint32(q + 42, true) };
    q += 46 + nl + v.getUint16(q + 30, true) + v.getUint16(q + 32, true); }
  const get = async name => { const f = files[name]; if (!f) return null; const at = f.off + 30 + v.getUint16(f.off + 26, true) + v.getUint16(f.off + 28, true), data = b.subarray(at, at + f.size);
    return f.method === 0 ? dec.decode(data) : new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); };
  const X = t => new DOMParser().parseFromString(t, 'application/xml'), tags = (el, t) => [...el.getElementsByTagName(t)];
  const ss = await get('xl/sharedStrings.xml'), strs = ss ? tags(X(ss), 'si').map(si => tags(si, 't').map(t => t.textContent).join('')) : [];
  const sheet = Object.keys(files).filter(n => /^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort((a, c) => parseInt(a.slice(19)) - parseInt(c.slice(19)))[0];
  if (!sheet) throw new Error('no sheet found');
  const colN = r => [...String(r || '').replace(/\d+/g, '')].reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1;
  return tags(X(await get(sheet)), 'row').map(r => { const out = []; tags(r, 'c').forEach(c => { const t = c.getAttribute('t'), val = tags(c, 'v')[0]?.textContent ?? '';
    const k = c.getAttribute('r') ? colN(c.getAttribute('r')) : out.length; out[k] = t === 's' ? strs[+val] ?? '' : t === 'inlineStr' ? tags(c, 't').map(x => x.textContent).join('') : val; });
    return Array.from(out, x => String(x ?? '').replace(/[\t\n]/g, ' ')).join('\t'); }).filter(l => l.trim()).join('\n'); }
async function rowsFromFile(f){ if (!SHEET_RE.test(f.name)) throw new Error(`${f.name} is not an Excel or CSV file`);
  return /\.xlsx$/i.test(f.name) ? readXlsx(f) : (await f.text()).replace(/^﻿/, ''); }
function photoSet(files, label){ const map = {}, imgs = files.filter(f => IMG_RE.test(f.name));
  imgs.forEach(f => { const u = URL.createObjectURL(f); BLOB_NAMES[u] = f.name; const k = ignKey(f.name.replace(/\.[^.]+$/, '')) || f.name; map[k] = u; });
  return imgs.length ? { name: label || '', n: imgs.length, map } : null; }
const photoLabel = d => { if (typeof d === 'string') return clipName(d); const n = `${d.n} photo${d.n === 1 ? '' : 's'}`; return d.name ? `${d.name} · ${n}` : n; };

function openTeamImport(into, done, text = '', photoDir = '', srcFile = ''){
  const cols = `${into ? '' : '<b>Team ID</b>, <b>Team name</b>, '}<b>In-game name</b>, <b>Real name</b>, <b>Position</b>, <b>Role</b> (Main player, Substitute or Coach)`;
  const rowsIn = text ? parseSheet(text) : [], hasHead = rowsIn[0] && rowsIn[0].some(c => /in.?game|ign|team|position|role|real name/i.test(c)), nRows = rowsIn.length - (hasHead ? 1 : 0);
  modal(`<h2>Import ${into ? 'players' : 'teams and players'}</h2>
    <p class="steps"><b>1 · Add file</b><span>→</span>2 · Check</p>
    <p class="sub" style="margin:0 0 10px">Fill in the template in Excel or Google Sheets, then upload it as .xlsx or .csv. Columns: ${cols}. A header row is fine.</p>
    <div class="dropz fz ${text ? 'has' : ''}" id="tiDrop">${text
      ? `<div class="fz-file"><span class="fz-ic">${ICO.imp}</span><span class="fz-t"><b>${esc(srcFile || 'Rows')}</b><span class="sub">${nRows} row${nRows === 1 ? '' : 's'} read</span></span><button class="btn ghost sm" id="tiFile" type="button">Change…</button><button class="rmx" id="tiFX" aria-label="Remove file">×</button></div>`
      : `<div class="fz-empty"><b>Drop the .xlsx or .csv file here</b><span class="sub">or</span><button class="btn line sm" id="tiFile" type="button">${ICO.imp}Upload file…</button><button class="btn txt" id="tiTpl" type="button">Download template</button></div>`}<div class="dropmsg">Drop the file to read its rows</div></div>
    <div class="lbl" style="margin-top:14px">Player photos <span class="sub" style="text-transform:none;letter-spacing:0;font-weight:500">· optional · each picture named after the in-game name, e.g. Raiden.png · square, 600 × 600 px or larger, face in the middle</span></div>
    <div class="impdirs dropz" id="phDrop">${photoDir ? `<div class="impdir"><span title="${esc(typeof photoDir === 'string' ? photoDir : photoLabel(photoDir))}">${esc(photoLabel(photoDir))}</span><button class="rmx" id="tiPhX" aria-label="Remove photos">×</button></div>`
      : `<div class="row" style="gap:8px"><button class="btn line sm" id="tiPh" type="button">Choose a folder…</button><span class="sub">or drop pictures or a folder here</span></div>`}<div class="dropmsg">Drop pictures or a folder</div></div>
    <div class="mfoot"><button class="btn ghost" onclick="closeModal()">Cancel</button><button class="btn pri" id="tiGo" ${nRows > 0 ? '' : 'disabled'}>Next: check →</button></div>`, () => {
    $('#modal').classList.add('wide');
    const reopen = (t, ph, src) => openTeamImport(into, done, t, ph, src);
    const loadRows = async f => { if (!f) return; try { const t = await rowsFromFile(f); if (!t.trim()) return toast(`${f.name} has no rows`); reopen(t, photoDir, f.name); } catch (e) { toast(`Could not read ${f.name}: ${e.message}`); } };
    const loadPhotos = (files, label) => { const set = photoSet(files, label); if (!set) return toast('No pictures found (PNG, JPG or WebP)'); reopen(text, set, srcFile); toast(`${set.n} photo${set.n === 1 ? '' : 's'} ready – matched by file name in the next step`); };
    const dropOn = (el, fn) => { el.ondragover = e => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); el.classList.add('over'); } };
      el.ondragleave = e => { if (!el.contains(e.relatedTarget)) el.classList.remove('over'); };
      el.ondrop = async e => { e.preventDefault(); el.classList.remove('over'); fn(await droppedFiles(e)); }; };
    $('#tiFile').onclick = async () => loadRows((await pickFiles({ accept: '.xlsx,.csv,.tsv,.txt' }))[0]);
    dropOn($('#tiDrop'), fs => { const f = fs.find(x => SHEET_RE.test(x.name)); if (f) loadRows(f); else if (fs.some(x => IMG_RE.test(x.name))) loadPhotos(fs); else toast('Drop an Excel (.xlsx) or CSV file'); });
    dropOn($('#phDrop'), fs => loadPhotos(fs, fs.length && fs[0].webkitRelativePath ? fs[0].webkitRelativePath.split('/')[0] : ''));
    const tpl = $('#tiTpl'); if (tpl) tpl.onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(xlsx([[into ? 'Players' : 'Teams and players', TEAM_SAMPLE.split('\n').map(l => l.split('\t').slice(into ? 2 : 0))]])); a.download = into ? 'players-template.xlsx' : 'teams-template.xlsx'; a.click(); };
    const fx = $('#tiFX'); if (fx) fx.onclick = () => reopen('', photoDir, '');
    const ph = $('#tiPh'); if (ph) ph.onclick = async () => { const fs = await pickFiles({ folder: true }); loadPhotos(fs, fs[0]?.webkitRelativePath.split('/')[0]); };
    const px = $('#tiPhX'); if (px) px.onclick = () => reopen(text, '', srcFile);
    $('#tiGo').onclick = () => teamImportReview(into, done, text, photoDir, srcFile);
  });
}
async function teamImportReview(into, done, text, photoDir, srcFile = ''){
  let rows = parseSheet(text);
  const head = rows[0] && rows[0].some(c => /in.?game|ign|team|position|role|real name/i.test(c));
  const cols = into ? ['ign', 'name', 'pos', 'sq'] : ['tag', 'tname', 'ign', 'name', 'pos', 'sq'];
  let idx = Object.fromEntries(cols.map((c, i) => [c, i]));
  if (head) { const h = rows.shift().map(c => c.toLowerCase());
    const find = re => h.findIndex(c => re.test(c));
    idx = { tag: find(/team.?id|^tag$|^team$/), tname: find(/team.?name/), ign: find(/in.?game|ign|nick/), name: find(/real|full.?name|^name$/), pos: find(/pos|lane/), sq: find(/role|squad|status/) };
    if (idx.tag < 0 && !into) idx.tag = find(/team/); }
  const cell = (r, k) => idx[k] >= 0 ? (r[idx[k]] || '').trim() : '';
  let photos = {};
  if (photoDir?.map) photos = { ...photoDir.map };
  else if (photoDir) { try { const r = await fetch('api/tm/ls?path=' + encodeURIComponent(photoDir) + '&ext=.png,.jpg,.jpeg,.webp'); if (r.ok) (await r.json()).files.forEach(f => { const k = ignKey(f.name.replace(/\.[^.]+$/, '')) || f.name; photos[k] = f.path; }); } catch {} }
  // one row = one member; problems are shown, not guessed silently
  // rows without a Team ID (e.g. the players template used on the Teams page) can all be put in one team
  const give = {};   // ignKey(player) → photo key, for pictures whose file name matches no one
  const photoFile = k => { const u = photos[k]; return BLOB_NAMES[u] || String(u).split(/[\\/]/).pop(); };
  const fill = { tag: '', name: '', isNew: false }, nNoTag = into ? 0 : rows.filter(r => !cell(r, 'tag')).length;
  const build = () => rows.map((r, n) => {
    const ign = cell(r, 'ign'), posRaw = cell(r, 'pos'), sqRaw = cell(r, 'sq'), sq = SQ_ALIAS[sqRaw.toLowerCase()] ?? null, pos = POS_ALIAS[posRaw.toLowerCase()] ?? (posRaw ? null : '');
    const own = cell(r, 'tag'), taken = !own && fill.isNew && fill.tag && team(fill.tag);
    const tag = into ? into.tag : own || (taken ? '' : fill.tag), t = into || team(tag), issues = [];
    if (!ign) issues.push('No in-game name');
    if (!into && !tag) issues.push('No team ID');
    if (sq === null) issues.push(`Role “${sqRaw}” is not Main player, Substitute or Coach`);
    if (pos === null) issues.push(`Position “${posRaw}” is unknown`);
    const ex = ign && t?.members.find(m => ignKey(m.ign) === ignKey(ign));
    return { n: n + 1 + (head ? 1 : 0), tag, tname: into ? into.name : own ? cell(r, 'tname') : fill.name || (t?.name ?? ''), ign, name: cell(r, 'name'), sq: sq ?? 'main', pos: sq === 'coach' ? '' : pos || '', issues, exists: !!ex, newTeam: !into && !!tag && !t, photo: (ign && (photos[give[ignKey(ign)]] || photos[ignKey(ign)])) || '', on: !issues.some(i => /No /.test(i)) };
  });
  let items = build();
  const draw = () => {
    const teamsNew = [...new Set(items.filter(i => i.newTeam && i.on).map(i => i.tag))];
    const live = D().teams.filter(t => !t.removed);
    const fillBar = nNoTag ? `<div class="tifill"><span><b>${nNoTag} row${nNoTag === 1 ? ' has' : 's have'} no Team ID.</b> ${nNoTag === rows.length ? 'This looks like the players template. ' : ''}Put ${nNoTag === 1 ? 'it' : 'them'} in</span>
      <select class="field sm" id="tiFill"><option value="">Choose a team…</option>${live.map(t => `<option value="${esc(t.tag)}" ${!fill.isNew && fill.tag === t.tag ? 'selected' : ''}>${esc(t.tag)} · ${esc(t.name || t.tag)}</option>`).join('')}<option value="+new" ${fill.isNew ? 'selected' : ''}>New team…</option></select>
      ${fill.isNew ? `<input class="field sm" id="tiNT" placeholder="Team ID" value="${esc(fill.tag)}" style="width:90px"><input class="field sm" id="tiNN" placeholder="Team name" value="${esc(fill.name)}" style="width:160px">${fill.tag && team(fill.tag) ? '<span class="iss">That ID is taken – choose it from the list instead</span>' : ''}` : ''}</div>` : '';
    const use = items.filter(i => i.on), nAdd = use.filter(i => !i.exists).length, nUpd = use.filter(i => i.exists).length, nIss = items.filter(i => i.issues.length).length;
    const byTeam = {}; items.forEach(i => (byTeam[i.tag || '—'] ??= []).push(i));
    const named = new Set(items.filter(i => i.ign).map(i => ignKey(i.ign))), loose = Object.keys(photos).filter(k => !named.has(k));   // stays listed after it is given, so it can be changed
    const who = items.filter(i => i.ign).map(i => [ignKey(i.ign), i]).filter((x, n, a) => a.findIndex(y => y[0] === x[0]) === n);
    const looseBox = loose.length ? `<div class="tium"><b>${loose.length} photo${loose.length === 1 ? '' : 's'} matched no player.</b> <span class="sub">The file name must be the in-game name. Pick who each one belongs to, or leave it out.</span>
      ${loose.map(k => `<div class="row"><span class="tirf" style="background-image:url('${clipUrl(photos[k])}')"></span><span class="fn" title="${esc(photoFile(k))}">${esc(photoFile(k))}</span>
        <select class="field sm" data-give="${esc(k)}"><option value="">Leave out</option>${who.map(([g, i]) => `<option value="${esc(g)}" ${give[g] === k ? 'selected' : ''}>${esc(i.ign)}${i.photo && give[g] !== k ? ' (replace photo)' : ''}</option>`).join('')}</select></div>`).join('')}</div>` : '';
    modal(`<h2>Import ${into ? 'players' : 'teams and players'}</h2>
      <p class="steps">1 · Add file<span>→</span><b>2 · Check</b></p>
      <p class="sub" style="margin:-4px 0 14px">${srcFile ? `<b>${esc(srcFile)}</b> · ` : ''}${items.length} row${items.length === 1 ? '' : 's'}${photoDir ? (typeof photoDir === 'string' ? ` · photos from <b>${esc(photoLabel(photoDir))}</b>` : ` · <b>${esc(photoLabel(photoDir))}</b> to match`) : ''}</p>
      <div class="vsum">${teamsNew.length ? `<span class="ok">+ ${teamsNew.length} new team${teamsNew.length === 1 ? '' : 's'}</span>` : ''}<span class="ok">+ ${nAdd} new member${nAdd === 1 ? '' : 's'}</span>${nUpd ? `<span>${nUpd} already in the team, updated</span>` : ''}${nIss ? `<span class="warn">${nIss} row${nIss === 1 ? '' : 's'} to check</span>` : ''}</div>
      ${fillBar}<div class="tir">${Object.entries(byTeam).map(([tag, list]) => `<div class="tirt"><b>${tag === '—' ? 'No team ID' : esc(tag)}</b>${list[0].tname && list[0].tname !== tag ? ` <span class="sub">${esc(list[0].tname)}</span>` : ''}${list[0].newTeam ? '<span class="tag">New team</span>' : ''}</div>
        ${list.map(i => `<label class="tirr ${i.issues.length ? 'warn' : ''} ${i.on ? '' : 'off'}"><input type="checkbox" data-ti="${items.indexOf(i)}" ${i.on ? 'checked' : ''} ${i.ign && (into || i.tag) ? '' : 'disabled'}>
          <span class="tirf" style="${i.photo ? `background-image:url('${clipUrl(i.photo)}')` : ''}">${i.photo ? '' : esc(initials(i.ign || '?'))}</span>
          <span class="vtx"><b>${esc(i.ign || '(no name)')}</b><small>${esc(i.name || '')}</small></span>
          <span class="tirp">${SQUADS.find(x => x[0] === i.sq)[3]}</span><span class="tirp pos">${i.sq === 'coach' ? '—' : esc(i.pos || 'top (default)')}</span>
          <span class="tirs">${i.issues.length ? `<small class="iss">${i.issues.map(esc).join('<br>')}</small>` : i.exists ? '<small>Updates</small>' : '<small class="ok">New</small>'}</span></label>`).join('')}`).join('')}</div>${looseBox}
      <div class="mfoot"><button class="btn ghost" id="tiBack">Back</button><span style="flex:1"></span><button class="btn ghost" onclick="closeModal()">Cancel</button><button class="btn pri" id="tiOk" ${use.length ? '' : 'disabled'}>${[teamsNew.length && `Add ${teamsNew.length} team${teamsNew.length === 1 ? '' : 's'}`, nAdd && `${teamsNew.length ? 'add' : 'Add'} ${nAdd} new member${nAdd === 1 ? '' : 's'}`, nUpd && `${teamsNew.length || nAdd ? 'update' : 'Update'} ${nUpd}`].filter(Boolean).join(', ') || 'Import'}</button></div>`, () => {
      $('#modal').classList.add('wide');
      $$('[data-ti]').forEach(x => x.onchange = () => { items[+x.dataset.ti].on = x.checked; draw(); });
      $$('[data-give]').forEach(x => x.onchange = () => { const k = x.dataset.give; Object.keys(give).forEach(g => { if (give[g] === k) delete give[g]; }); if (x.value) give[x.value] = k; items = build(); draw(); });
      const tf = $('#tiFill'); if (tf) tf.onchange = () => { fill.isNew = tf.value === '+new'; fill.tag = fill.isNew ? '' : tf.value; fill.name = ''; items = build(); draw(); $(fill.isNew ? '#tiNT' : '#tiFill')?.focus(); };
      const nt = $('#tiNT'), nn = $('#tiNN'); if (nt) { const upd = () => { fill.tag = nt.value.trim().toUpperCase().replace(/[^A-Z0-9_.-]/g, ''); fill.name = nn.value.trim(); items = build(); draw(); };
        nt.onchange = upd; nn.onchange = upd; }
      $('#tiBack').onclick = () => openTeamImport(into, done, text, photoDir, srcFile);
      $('#tiOk').onclick = () => {
        items.filter(i => i.on).forEach(i => {
          let t = into || team(i.tag);
          if (!t) { t = { tag: i.tag, id: i.tag, name: i.tname || i.tag, color: `hsl(${hue(i.tag)} 30% 35%)`, logo: '', removed: false, members: [] }; D().teams.push(t); }
          let m = t.members.find(x => ignKey(x.ign) === ignKey(i.ign));
          if (!m) { m = { ign: i.ign, name: '', role: '', squad: 'main', photo: '' }; t.members.push(m); }
          Object.assign(m, { ign: i.ign, squad: i.sq, role: i.sq === 'coach' ? '' : i.pos || m.role || 'top' }); if (i.name) m.name = i.name; if (i.photo) m.photo = clipUrl(i.photo);
          if (!into) sortSquad(t);
        });
        closeModal(); done(); toast(into ? `${use.length} members imported · press Save to keep them` : `${use.length} members imported${teamsNew.length ? ` · ${teamsNew.length} new team${teamsNew.length === 1 ? '' : 's'}` : ''}`); };
    });
  };
  draw();
}
// team page edits a copy; Save puts it in the tournament, Discard drops it
const NEW_TEAM = '__new';
const teamAbbr = s => { const w = s.toUpperCase().match(/[A-Z0-9]+/g) || []; return (w.length > 1 ? w.map(x => x[0]).join('') : (w[0] || '').slice(0, 3)).slice(0, 4); };
const teamDirty = () => { const d = S.tdraft; if (!d || S.page !== 'teamdetail') return false;
  if (d.isNew) { const t = d.t; return !!(t.name || t.tag || t.logo || t.members.some(m => m.ign || m.name || m.photo)); }
  return JSON.stringify(d.t) !== JSON.stringify(d.of); };
PAGES.teamdetail = () => {
  const isNew = S.detail === NEW_TEAM && !!S.tdraft?.isNew;
  const real = isNew ? null : team(S.detail); if (!isNew && !real) return go('teams');
  if (real) { real.members.forEach(m => { if (!m.squad) m.squad = 'main'; });
    if (S.tdraft?.of !== real) S.tdraft = { of: real, t: JSON.parse(JSON.stringify(real)) }; }
  const t = S.tdraft.t;
  const sq = k => t.members.filter(m => m.squad === k).length, nMain = sq('main'), nSub = sq('sub'), nCoach = sq('coach');
  const ts = teamStats().find(x => x.tag === t.tag), stat = `${nMain} player${nMain === 1 ? '' : 's'}${nSub ? ` · ${nSub} sub${nSub === 1 ? '' : 's'}` : ''}${nCoach ? ` · ${nCoach} coach${nCoach === 1 ? '' : 'es'}` : ''}` + (ts && ts.n ? ` · ${ts.w}W ${ts.l}L · ${pct(ts.wr)} win rate` : ' · No games yet');
  $('#page').innerHTML = `<div class="th">
    <button class="th-logo" id="tLogo" style="${t.logo ? `background-image:url(${t.logo})` : `background-color:${t.color}`}" title="Change logo">${t.logo ? '' : esc(t.tag.slice(0,2))}<span>Change</span></button>
    <div class="th-id"><span class="tlab">Team name</span><span class="row" style="gap:4px;flex-wrap:nowrap"><input class="tname" id="tName" value="${esc(isNew ? t.name : (t.name || t.tag))}" placeholder="Team name" aria-label="Team name">${t.removed || isNew ? '' : `<button class="xbtn" id="tDel" aria-label="Remove team" title="Remove team"><svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M6 1.5h4l.5 1H14V4H2V2.5h3.5zM3.2 5h9.6l-.7 9.5H3.9zm3 1.6v6.2h1.2V6.6zm2.4 0v6.2h1.2V6.6z"/></svg></button>`}</span>
      <label class="tid">ID <input id="tId" value="${esc(t.tag)}" placeholder="e.g. DRG" aria-label="Team ID" title="Short name used in matches. Changing it doesn't update saved games."></label>
      <span class="th-stat">${stat}${t.removed ? ' · <span class="tag off">Removed</span>' : ''}${t.logo ? ' · <button class="btn txt" id="tLogoX">Remove logo</button>' : ''}</span></div>
    <span class="sp" style="flex:1"></span>${t.removed ? '<button class="btn pri sm" id="tRestore">Restore team</button>' : '<button class="btn line sm" id="tImp" title="Paste many players at once from Excel or Google Sheets">Import players…</button>'}
  </div>
  ${SQUADS.map(([k, title, addLabel]) => { const list = t.members.map((p, i) => [p, i]).filter(([p]) => p.squad === k);
    return `<div class="sqh"><h3>${title}</h3><span class="sub">${list.length}</span></div>
  <div class="roster">
    ${list.map(([p, i]) => `<div class="rc ${k}">
      <div class="rc-top"><button class="rc-x" data-mdel="${i}" aria-label="Remove ${esc(p.ign || 'player')}" title="Remove">✕</button></div>
      <button class="rc-face" data-mph="${i}" style="${p.photo ? `background-image:url(${p.photo})` : `background-color:${t.color}`}" title="${p.photo ? 'Change photo' : 'Add photo'} – ${PHOTO_HINT}">${p.photo ? '' : esc(initials(p.ign || '?'))}<span>Photo</span></button>
      <input class="rc-ign" data-m="${i}.ign" value="${esc(p.ign)}" placeholder="${k === 'coach' ? 'Nickname' : 'In-game name'}" aria-label="${k === 'coach' ? 'Nickname' : 'In-game name'}">
      <input class="rc-name" data-m="${i}.name" value="${esc(p.name)}" placeholder="Add real name" aria-label="Real name">
      <span class="rc-sels">
        <span class="rc-role sq" title="Squad role"><select data-m="${i}.squad" aria-label="Squad role">${SQUADS.map(([v, , , l]) => `<option value="${v}" ${v === p.squad ? 'selected' : ''}>${l}</option>`).join('')}</select></span>
        ${k === 'coach' ? '' : `<span class="rc-role" title="Position in game"><select data-m="${i}.role" aria-label="Position in game">${roleOpts(p.role)}</select></span>`}
      </span>
    </div>`).join('')}
    <button class="rc add" data-madd="${k}"><span class="pl">+</span>${addLabel}</button>
  </div>`; }).join('')}
  <div class="savebar" id="saveBar"><span class="sbt"></span><span style="flex:1"></span><button class="btn ghost sm" id="tDiscard">${isNew ? 'Cancel' : 'Discard'}</button><button class="btn pri sm" id="tSave">${isNew ? 'Create team' : 'Save changes'}</button></div>`;
  const bar = () => { const el = $('#saveBar'); el.classList.toggle('err', !!S.tsaveErr); $('#tSave').textContent = S.tsaveErr ? 'Try again' : isNew ? 'Create team' : 'Save changes';
    if (S.tsaveErr) { el.classList.add('dirty'); el.querySelector('.sbt').innerHTML = `<i></i>Couldn't save · ${esc(S.tsaveErr)}`; $('#tSave').disabled = $('#tDiscard').disabled = false; return; }
    if (isNew) { el.classList.add('dirty'); el.querySelector('.sbt').innerHTML = '<i></i>New team · not created yet'; $('#tDiscard').disabled = false;
      const ok = !!(t.name.trim() && t.tag); $('#tSave').disabled = !ok; $('#tSave').title = ok ? '' : 'Add a team name and ID first'; return; }
    const d = teamDirty(); el.classList.toggle('dirty', d);
    el.querySelector('.sbt').innerHTML = d ? '<i></i>Unsaved changes' : '✓ All changes saved'; $('#tSave').disabled = $('#tDiscard').disabled = !d; };
  const save = bar, flashSaved = bar;
  bar();
  $('#tDiscard').onclick = () => { S.tdraft = null; S.tsaveErr = null; if (isNew) return go('teams'); render(); toast('Changes discarded'); };
  $('#tSave').onclick = () => {
    if (S.sim.saveFail) { S.tsaveErr = 'the folder is read-only'; bar(); $('#saveBar .sbt').title = 'The tournament folder is read-only. Your changes are still here: try again, or discard them.'; return; }
    S.tsaveErr = null;
    if (isNew) { if (!t.name.trim() || !t.tag) return toast('Add a team name and ID'); if (team(t.tag)) return toast('That ID is taken');
      const nt = JSON.parse(JSON.stringify(t)); delete nt._idT; nt.name = nt.name.trim(); nt.id = nt.tag;
      nt.members = nt.members.filter(m => m.ign.trim() || m.name.trim() || m.photo);
      D().teams.push(nt); S.tdraft = null; S.detail = nt.tag; render(); toast(`${nt.name} created`); return; }
    const old = real.tag;
    if (t.tag !== old) { if (!t.tag || team(t.tag)) { toast('That ID is taken'); return; } D().series.forEach(s => { if (s.a === old) s.a = t.tag; if (s.b === old) s.b = t.tag; }); }
    t.members = t.members.filter(m => m.ign.trim() || m.name.trim() || m.photo);   // empty cards are dropped
    Object.assign(real, JSON.parse(JSON.stringify(t))); S.detail = real.tag; S.tdraft = null; render(); toast('Saved'); };
  const ti = $('#tImp'); if (ti) ti.onclick = () => openTeamImport(t, () => { sortSquad(t); render(); });
  $('#tName').onchange = e => { t.name = isNew ? e.target.value.trim() : (e.target.value.trim() || t.tag); save(); };
  $('#tId').onchange = e => { const v = e.target.value.trim().toUpperCase(); if (isNew) { t._idT = !!v; t.tag = t.id = v; e.target.value = v; if (v && team(v)) toast('That ID is taken'); return bar(); }
    if (!v || (v !== real.tag && team(v))) { toast('That ID is taken'); return render(); }
    t.tag = t.id = v; save(); };
  $('#tLogo').onclick = () => pickImage(url => { t.logo = url; t.logoPath = ''; render(); flashSaved(); });
  const lx = $('#tLogoX'); if (lx) lx.onclick = () => { t.logo = ''; render(); flashSaved(); };
  const rs = $('#tRestore'); if (rs) rs.onclick = () => { t.removed = real.removed = false; render(); toast('Restored'); };
  const td = $('#tDel'); if (td) td.onclick = () => confirmBox('Remove team?', `<b>${esc(real.tag)}</b> stays in old games but can't be chosen for new matches.`, 'Remove', () => { t.removed = real.removed = true; render(); });
  $$('[data-mdel]').forEach(b => b.onclick = () => { const i = +b.dataset.mdel; confirmBox('Remove player?', `<b>${esc(t.members[i].ign || 'This player')}</b> leaves ${esc(t.tag)}. Saved games keep the name.`, 'Remove', () => { t.members.splice(i, 1); render(); flashSaved(); }); });
  $$('[data-madd]').forEach(x => x.onclick = () => { const squad = x.dataset.madd, used = t.members.filter(m => m.squad === 'main').map(m => m.role);
    t.members.push({ ign:'', name:'', squad, role: squad === 'coach' ? '' : ROLES.find(r => !used.includes(r)) || 'top', photo:'' });
    sortSquad(t); render(); const n = t.members.filter(m => m.squad === squad).length; const ins = $$(`.rc.${squad} .rc-ign`); ins[n - 1]?.focus(); });
  $$('.th input, .rc input').forEach(el => el.oninput = () => { const k = el.dataset.m?.split('.'); if (k) t.members[+k[0]][k[1]] = el.value; else if (el.id === 'tName') { t.name = isNew ? el.value.trim() : (el.value.trim() || t.tag); if (isNew && !t._idT) { let v = teamAbbr(t.name), k = 2; const base = v; while (v && team(v)) v = base + k++; t.tag = t.id = v; $('#tId').value = v; } }
    else if (el.id === 'tId' && isNew) { t.tag = t.id = el.value.trim().toUpperCase(); t._idT = !!t.tag; } bar(); });
  if (isNew && !t.name) $('#tName').focus();
  $$('[data-m]').forEach(el => el.onchange = () => { const [i, k] = el.dataset.m.split('.'); const m = t.members[+i]; m[k] = el.value; save();
    if (k === 'squad') { if (m.squad !== 'coach' && !m.role) m.role = 'top'; sortSquad(t); render(); toast(`${m.ign || 'Player'} moved to ${SQUADS.find(x => x[0] === m.squad)[1]}`); return; }
    if (k === 'ign' && !m.photo) render(); });
  $$('[data-mph]').forEach(b => b.onclick = () => { const m = t.members[+b.dataset.mph]; pickImage((u, n) => cropPhoto(u, n, url => { m.photo = url; render(); flashSaved(); })); });
};

/* =================================================================== assets */
let DET_GROUPS = [], OV_BUNDLES = [];
function buildAssets(){
  const heroes = Object.values(HERO_PIC);
  DET_GROUPS = [
    { name:'Ban 30x30', id:'ban', type:'pictures', size:'30 × 30', empty:'None', folders:['ASSET/Detection asset/Ban 30x30'], pics: heroes.filter(h => h.ban).map(h => ({ name:h.name, src:picUrl('ban', h.ban), folder:'ASSET/Detection asset/Ban 30x30' })) },
    { name:'Pick 45x45', id:'pick', type:'pictures', size:'45 × 45', empty:'Hero, BLUE, RED', folders:['ASSET/Detection asset/Pick 45x45'], pics: heroes.filter(h => h.pick).map(h => ({ name:h.name, src:picUrl('pick', h.pick), folder:'ASSET/Detection asset/Pick 45x45' })) },
    { name:'Items', id:'item', type:'pictures', size:'32 × 32', empty:'', folders:[...new Set(Object.values(ITEM_PIC).map(i => 'rovdetect/Item/' + i.cat))], pics: Object.values(ITEM_PIC).map(i => ({ name:i.name, src:picUrl('item', i.file), folder:'rovdetect/Item/' + i.cat })) },
    { name:'Digits', id:'digits', type:'digit font', size:'12 × 18', empty:'', folders:['rovdetect/refs/digits'], pics:'0123456789:/'.split('').map(c => ({ name:c, src:'', folder:'rovdetect/refs/digits' })) },
  ];
  OV_BUNDLES = [
    { name:'Default heroes', kind:'heroes', entries: heroes.map(h => ({ key:h.name, label:h.name, image: h.icon ? 'ICON 300x300/' + h.icon : '', video:'' })) },
    { name:'Hero cards', kind:'heroes', entries: heroes.filter(h => h.card).map(h => ({ key:h.name, label:h.name, image:'PICK 158.290/' + h.card, video:'' })) },
    { name:'Items', kind:'items', entries: Object.values(ITEM_PIC).map(i => ({ key: normName(i.name), label:i.name, image:'Item/' + i.file, video:'' })) },
  ];
}
function profileBar(kind, tabs, newId){
  const isDet = kind === 'det', cur = isDet ? S.tour.detProfile : S.tour.ovProfile, list = isDet ? DET_PROFILES : OV_PROFILES, open = isDet ? S.detOpen : S.ovOpen;
  return `<div class="box abar"><span class="abar-p"><b>${isDet ? 'DETECTION' : 'OVERLAY STUDIO'} PROFILE</b>
    <select class="field sm" id="profSel" style="width:200px">${opts(list, cur)}<option disabled>──────────</option><option value="__folder">Open profiles folder…</option></select></span><span class="abar-sep"></span>
    <div class="alist">${tabs}</div><button class="btn ghost sm" id="${newId}">+ New bundle</button>
    <span style="flex:1"></span>${open === cur ? '' : `<span class="chip warn"><i></i>${isDet ? 'Detection' : 'Overlay Studio'} has ${esc(open)} open</span><button class="btn ghost sm" id="profOpen">Use ${esc(open)}</button>`}</div>`;
}
function wireProfile(kind){
  const isDet = kind === 'det';
  $('#profSel').onchange = e => { if (e.target.value === '__folder') { toast('Opens the profiles folder'); render(); return; } if (isDet) { S.tour.detProfile = e.target.value; S.detOpen = e.target.value; } else { S.tour.ovProfile = e.target.value; S.ovOpen = e.target.value; } toast('Profile switched – the open app reloads'); render(); };
  const po = $('#profOpen'); if (po) po.onclick = () => { if (isDet) S.tour.detProfile = S.detOpen; else S.tour.ovProfile = S.ovOpen; render(); toast('Using the open profile'); };
}
function nearName(a, b){ const x = a.toLowerCase().replace(/[^a-z0-9]/g, ''), y = b.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (x.length < 6 || y.length < 6 || Math.abs(x.length - y.length) > 2) return false; if (x === y) return true;
  let prev = [...Array(y.length + 1).keys()];
  for (let i = 1; i <= x.length; i++) { const row = [i]; for (let j = 1; j <= y.length; j++) row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1)); prev = row; }
  return prev[y.length] <= 2; }
function dupesOf(pics){ const m = new Map(); if (pics.length > 400) return m;
  for (let i = 0; i < pics.length; i++) for (let j = i + 1; j < pics.length; j++) if (nearName(pics[i].name, pics[j].name)) { m.set(i, pics[j].name); m.set(j, pics[i].name); }
  return m; }
const shortFolder = f => f.split('/').pop();
PAGES.detasset = () => {
  const g = DET_GROUPS[S.ui.assetSel] || DET_GROUPS[0], u = S.ui, flt = u.picFolder && g.folders.includes(u.picFolder) ? u.picFolder : '', q = (u.picQ || '').trim().toLowerCase();
  const dup = g.type === 'pictures' ? dupesOf(g.pics) : new Map();
  const shown = g.pics.map((p, i) => [p, i]).filter(([p]) => (!flt || p.folder === flt) && (!q || p.name.toLowerCase().includes(q)) && (!u.picDup || dup.has(g.pics.indexOf(p))));
  const cnt = f => g.pics.filter(p => p.folder === f).length;
  $('#page').innerHTML = `<h2>Detection asset</h2>${heroBanner()}${profileBar('det', DET_GROUPS.map((x, i) => `<div class="aopt-w ${i===S.ui.assetSel?'on':''}"><button class="aopt ${i===S.ui.assetSel?'on':''}" data-ag="${i}">${esc(x.name)}<small>${x.pics.length}</small></button><button class="aopt-m" data-agm="${i}" aria-label="More for ${esc(x.name)}" aria-haspopup="menu">···</button></div>`).join(''), 'agNew')}
  <div class="assets">
    <div class="grid">
      <div class="box">
        <div class="bh"><label class="lbl bname">Bundle name<input class="field" data-g="name" value="${esc(g.name)}"></label><span class="saved" id="sv">Saved ✓</span></div>
        <details class="adv" ${u.advOpen ? 'open' : ''}><summary>Advanced <span class="sub">${esc(g.id)} · ${esc(g.type)} · ${esc(g.size)}${g.empty ? ' · empty: ' + esc(g.empty) : ''}</span></summary>
          <div class="form">
            <label class="lbl">ID<span class="hint">The key Detection uses</span><input class="field" data-g="id" value="${esc(g.id)}"></label>
            <label class="lbl">Type<span class="hint">Pictures or a digit font</span><select class="field" data-g="type">${opts(['pictures','digit font'], g.type)}</select></label>
            <label class="lbl">Compare size<span class="hint">Pictures are shrunk to this</span><input class="field" data-g="size" value="${esc(g.size)}"></label>
            <label class="lbl">Empty-slot names<span class="hint">Names that mean "nothing here"</span><input class="field" data-g="empty" value="${esc(g.empty)}" placeholder="e.g. None, Empty"></label></div></details>
        <div class="row" style="justify-content:space-between;margin:18px 0 8px"><h3 style="margin:0">Folders</h3><button class="btn ghost sm" id="fAdd">+ Add folder</button></div>
        <div class="folders">${g.folders.length ? g.folders.map((f, i) => `<div class="folder"><svg viewBox="0 0 16 16" fill="currentColor" class="fic"><path d="M1 3h5l2 2h7v8H1z"/></svg><span title="${esc(f)}"><b>${esc(shortFolder(f))}</b> <em>${esc(f)}</em></span><small>${cnt(f)} pictures</small><button class="btn txt fa" data-fo="${i}">Open</button><button class="btn txt fa dngt" data-fr="${i}">Remove</button></div>`).join('') : '<p class="sub" style="margin:0">No folders yet. Add the folder with this bundle\'s pictures.</p>'}</div>
      </div>
      <div class="box">
        <div class="row" style="justify-content:space-between;margin-bottom:12px;gap:10px"><h3 style="margin:0">Pictures · ${g.pics.length}</h3>
          <span class="row" style="gap:8px"><input class="field sm" id="picQ" placeholder="Search pictures" value="${esc(u.picQ || '')}" style="width:200px"><button class="btn sm" id="picAdd">+ Add pictures</button></span></div>
        ${g.folders.length > 1 || dup.size ? `<div class="ftabs">${g.folders.length > 1 ? `<button class="${!flt?'on':''}" data-pf="">All <small>${g.pics.length}</small></button>${g.folders.map(f => `<button class="${flt===f?'on':''}" data-pf="${esc(f)}">${esc(shortFolder(f))} <small>${cnt(f)}</small></button>`).join('')}` : ''}
          ${dup.size ? `<button class="dupf ${u.picDup?'on':''}" id="picDup">⚠ ${dup.size} may be duplicates</button>` : ''}</div>` : ''}
        ${shown.length ? `<div class="pics">${shown.map(([p, i]) => `<div class="pic ${dup.has(i) ? 'dupe' : ''}" title="${esc(p.name)}${dup.has(i) ? ' – close to “' + esc(dup.get(i)) + '”' : ''}">${dup.has(i) ? '<b class="dtag">⚠</b>' : ''}${p.src ? `<span class="hc pic" style="background-image:url('${p.src}');width:44px;height:44px"></span>` : `<span class="item" style="font-size:12px">${esc(p.name)}</span>`}<span class="pn">${esc(p.name)}</span><button class="x" data-pd="${i}" aria-label="Delete ${esc(p.name)}">×</button></div>`).join('')}</div>`
          : `<p class="sub" style="margin:10px 0">No pictures match.</p>`}
      </div>
    </div>
  </div>`;
  wireProfile('det');
  const saved = () => { flashSaved(); };
  $$('[data-ag]').forEach(b => b.onclick = () => { S.ui.assetSel = +b.dataset.ag; u.picFolder = ''; u.picQ = ''; u.picDup = false; render(); });
  $$('[data-agm]').forEach(b => b.onclick = e => { e.stopPropagation(); const i = +b.dataset.agm, x = DET_GROUPS[i];
    pop(b, [{ label:'Duplicate bundle', run: () => { DET_GROUPS.splice(i + 1, 0, { ...x, name: x.name + ' copy', id: x.id + '_copy', folders:[...x.folders], pics: x.pics.map(p => ({ ...p })) }); S.ui.assetSel = i + 1; render(); toast('Bundle duplicated'); } },
      { label:'Delete bundle', danger:true, sep:true, run: () => confirmBox('Delete bundle?', `<b>${esc(x.name)}</b> and its settings leave the profile. Picture files stay on disk.`, 'Delete', () => { DET_GROUPS.splice(i, 1); S.ui.assetSel = 0; render(); toast('Bundle deleted'); }) }]); });
  $$('[data-g]').forEach(el => el.onchange = () => { g[el.dataset.g] = el.value; render(); saved(); });
  const adv = $('.adv'); adv.ontoggle = () => u.advOpen = adv.open;
  $$('[data-fo]').forEach(b => b.onclick = () => toast('Opens ' + g.folders[+b.dataset.fo]));
  $$('[data-fr]').forEach(b => b.onclick = () => { const f = g.folders[+b.dataset.fr]; confirmBox('Remove folder?', `<b>${esc(f)}</b> is no longer read for this bundle. Its files stay on disk.`, 'Remove', () => { g.folders.splice(+b.dataset.fr, 1); g.pics = g.pics.filter(p => p.folder !== f); render(); saved(); }); });
  $('#fAdd').onclick = async () => { const pth = await choosePath({ kind:'folder', title:'Add a picture folder', hint:'Every picture inside becomes a name Detection can find. The file name is the name.' }); if (!pth) return; g.folders.push(pth); render(); saved(); };
  $$('[data-pf]').forEach(b => b.onclick = () => { u.picFolder = b.dataset.pf; render(); });
  const pq = $('#picQ'); pq.oninput = () => { u.picQ = pq.value; const pos = pq.selectionStart; render(); const n = $('#picQ'); n.focus(); n.setSelectionRange(pos, pos); };
  const pd = $('#picDup'); if (pd) pd.onclick = () => { u.picDup = !u.picDup; render(); };
  $('#picAdd').onclick = () => pickImage((url, name) => { g.pics.push({ name: name.replace(/\.[^.]+$/, ''), src: url, folder: flt || g.folders[0] || '' }); render(); saved(); toast('Picture copied into the bundle'); });
  $$('[data-pd]').forEach(b => b.onclick = () => { const i = +b.dataset.pd; confirmBox('Delete picture?', `<b>${esc(g.pics[i].name)}</b> is deleted from the bundle folder.`, 'Delete', () => { g.pics.splice(i, 1); render(); saved(); }); });
  $('#agNew').onclick = () => { DET_GROUPS.push({ name:'New bundle', id:'bundle' + DET_GROUPS.length, type:'pictures', size:'32 × 32', empty:'', folders:[], pics:[] }); S.ui.assetSel = DET_GROUPS.length - 1; render(); };
};
const SIMS = [
  ['tourMissing', 'Tournament folder missing', 'Tournaments: a card that can\'t be opened, with Locate folder… and Remove from list', 'tours'],
  ['notTour', 'Imported folder isn\'t a tournament', 'Tournaments › Import folder: the folder has no tournament.json', 'tours'],
  ['saveFail', 'Can\'t save to disk', 'Team page Save and Match Controller End & save fail; the work is kept', 'teamdetail'],
  ['fileMissing', 'Asset files moved or deleted', 'Overlays Asset: missing pictures and videos, and a videos folder that can\'t be opened', 'ovasset'],
  ['emptyFolder', 'Import folder has nothing to import', 'Overlays Asset › Import…: no pictures or videos in the chosen folders', 'ovasset'],
  ['detectLost', 'Detection stops sending', 'Match Controller while a game is live and detecting', 'live'],
];
function setSim(k, v){ S.sim[k] = v; try { localStorage.setItem('nrelSim', JSON.stringify(S.sim)); } catch {} }
PAGES.settings = () => { const c = S.cout, SIZES = [[1920,1080],[1280,720],[2560,1440]]; coSend(coCfg());
  $('#page').innerHTML = `<h2>Settings</h2>
  <div class="box setbox"><h3>Output</h3><p class="sub" style="margin:-4px 0 18px">How the clean output looks to OBS. Start and stop it from the Match Controller.</p>
    <div class="setrow"><div class="setl"><b>Background</b><span class="sub">What OBS sees behind the scene</span></div>
      <div><div class="seg">${CO_BG.map(([k, l]) => `<button data-cobg="${k}" class="${c.bg===k?'on':''}">${l}</button>`).join('')}</div>
      <p class="sub sethint">${esc(CO_BG.find(b => b[0]===c.bg)[2])}</p></div></div>
    <div class="setrow"><div class="setl"><b>Canvas size</b><span class="sub">Match your OBS canvas</span></div>
      <div><div class="seg">${SIZES.map(([w, h]) => `<button data-cosz="${w}x${h}" class="${c.w===w&&c.h===h&&!S.ui.coCustom?'on':''}">${w} × ${h}</button>`).join('')}<button data-cosz="custom" class="${SIZES.some(([w,h]) => c.w===w&&c.h===h) && !S.ui.coCustom ? '' : 'on'}">Custom</button></div>
      ${S.ui.coCustom || !SIZES.some(([w,h]) => c.w===w&&c.h===h) ? `<div class="row" style="gap:8px;margin-top:10px"><input class="field ms" id="coW" value="${c.w}" aria-label="Width"> <span class="sub">×</span> <input class="field ms" id="coH" value="${c.h}" aria-label="Height"> <span class="sub">px</span></div>` : ''}
      ${c.on ? '<p class="sub sethint">The open clean output window updates right away.</p>' : ''}</div></div>
  </div>
  <div class="box setbox" style="margin-top:16px"><h3>Problem states <span class="tag" style="vertical-align:2px">Design preview</span></h3>
    <p class="sub" style="margin:-4px 0 8px">See how each screen looks when something goes wrong. The real app shows these only when the problem happens.</p>
    ${SIMS.map(([k, t, d, pg]) => `<div class="simrow"><div class="simt"><b>${t}</b><span class="sub">${d}</span></div>${S.sim[k] && pg ? `<button class="btn txt simgo" data-simgo="${pg}">Go to page ›</button>` : ''}<button class="toggle ${S.sim[k] ? 'on' : ''}" data-sim="${k}" role="switch" aria-checked="${!!S.sim[k]}" aria-label="${t}"></button></div>`).join('')}
  </div>`;
  $$('[data-cobg]').forEach(b => b.onclick = () => { c.bg = b.dataset.cobg; render(); });
  $$('[data-cosz]').forEach(b => b.onclick = () => { if (b.dataset.cosz === 'custom') S.ui.coCustom = true; else { S.ui.coCustom = false; [c.w, c.h] = b.dataset.cosz.split('x').map(Number); } render(); });
  const num = (id, k) => { const f = $(id); if (f) f.onchange = e => { const v = Math.round(+e.target.value); if (v >= 320 && v <= 7680) c[k] = v; render(); }; };
  num('#coW', 'w'); num('#coH', 'h');
  $$('[data-sim]').forEach(b => b.onclick = () => { setSim(b.dataset.sim, !S.sim[b.dataset.sim]); render(); });
  $$('[data-simgo]').forEach(b => b.onclick = () => { const g = b.dataset.simgo; if (g === 'tours') { S.tour = null; return go('tours'); } if (g === 'teamdetail') return go('teamdetail', D().teams[0]?.tag); go(g); });
};
PAGES.ovasset = () => {
  const b = OV_BUNDLES[S.ui.ovBundle] || OV_BUNDLES[0], u = S.ui, q = (u.ovQ || '').trim().toLowerCase(), f = u.ovF || '', view = u.ovView || 'list';
  const isCard = b.name === 'Hero cards', noImg = b.entries.filter(e => !e.image).length, noVid = b.entries.filter(e => !e.video).length;
  const rows = b.entries.map((e, i) => [e, i]).filter(([e, i]) => (!q || (e.label + ' ' + e.key).toLowerCase().includes(q)) && (f !== 'img' || !e.image) && (f !== 'vid' || !e.video) && (f !== 'miss' || (S.sim.fileMissing && ((e.image && i % 29 === 4) || (e.video && i % 2 === 0)))));
  const mPic = (e, i) => !!(S.sim.fileMissing && e.image && i % 29 === 4), mVid = (e, i) => !!(S.sim.fileMissing && e.video && i % 2 === 0);
  const nMiss = S.sim.fileMissing ? b.entries.filter((e, i) => mPic(e, i) || mVid(e, i)).length : 0;
  const thumb = (e, i) => mPic(e, i) ? `<button class="ovth miss ${isCard ? 'card' : ''}" data-oi="${i}" title="File not found: ${esc(e.image)} · click to choose another">!</button>` : `<button class="ovth ${isCard ? 'card' : ''} ${e.image ? '' : 'empty'}" data-oi="${i}" title="${e.image ? esc(e.image) + ' · click to change' : 'Choose a picture'}">${e.video ? '<i class="vbadge" title="Has a video">▶</i>' : ''}${!e.image ? '<span>+</span>' : e.src ? `<span class="hc pic" style="background-image:url('${e.src}')"></span>` : b.kind === 'items' ? itm(e.label) : hc(e.key, '', isCard ? 'card' : 'icon')}</button>`;
  const vid = (e, i) => e.video ? `<button class="vchip ${mVid(e, i) ? 'miss' : ''}" data-ovm="${i}" title="${mVid(e, i) ? 'File not found: ' + esc(e.video) + ' · click to replace' : esc(clipName(e.video)) + ' · click for options'}" aria-haspopup="menu">${mVid(e, i) ? '!' : '▶'} <span>${esc(clipName(e.video))}</span> ▾</button>` : `<button class="btn txt vadd" data-ov="${i}">+ Video</button>`;
  const keyDiff = e => e.key && e.key !== e.label && normName(e.key) !== normName(e.label);
  $('#page').innerHTML = `<h2>Overlays asset</h2>${heroBanner()}${profileBar('ov', OV_BUNDLES.map((x, i) => `<div class="aopt-w ${i===u.ovBundle?'on':''}"><button class="aopt ${i===u.ovBundle?'on':''}" data-ob="${i}">${esc(x.name)}<small>${x.entries.length}</small></button><button class="aopt-m" data-obm="${i}" aria-label="More for ${esc(x.name)}" aria-haspopup="menu">···</button></div>`).join(''), 'obNew')}
  <div class="assets">
    <div class="box">
      <div class="bh"><label class="lbl bname">Bundle name<input class="field" id="obName" value="${esc(b.name)}"></label><span class="tag" style="margin-bottom:9px">${esc(b.kind)}</span><span class="saved" id="sv" style="margin-bottom:10px">Saved ✓</span></div>
      <div class="ovtool">
        <input class="field sm" id="ovQ" placeholder="Search ${esc(b.kind)}" value="${esc(u.ovQ || '')}" style="width:220px">
        <div class="ftabs" style="margin:0"><button class="${!f?'on':''}" data-of="">All <small>${b.entries.length}</small></button>${noImg ? `<button class="${f==='img'?'on':''}" data-of="img">No image <small>${noImg}</small></button>` : ''}<button class="${f==='vid'?'on':''}" data-of="vid">No video <small>${noVid}</small></button>${nMiss ? `<button class="missf ${f==='miss'?'on':''}" data-of="miss" title="Files that were moved, renamed or deleted">⚠ Missing files <small>${nMiss}</small></button>` : ''}</div>
        <span style="flex:1"></span>
        <div class="seg"><button data-ovv="list" class="${view==='list'?'on':''}" title="List">☰ List</button><button data-ovv="grid" class="${view==='grid'?'on':''}" title="Grid">▦ Grid</button></div>
        <button class="btn ghost sm" id="oeAdd" title="Add one ${b.kind === 'items' ? 'item' : 'hero'} by hand">+ Add ${b.kind === 'items' ? 'item' : 'hero'}</button><button class="btn pri sm" id="oeImp" title="Pictures and videos from a folder: matches are updated, new names become new entries">Import…</button></div>
      ${!b.entries.length ? `<button class="ovempty" id="oeEmpty"><b>Import a folder</b><span>Pictures and videos in it become ${b.kind === 'items' ? 'items' : 'heroes'}, named after their files: Aleister.png and aleister_pick.webm go to one hero.</span><i class="btn pri sm">Import…</i></button>`
      : !rows.length ? `<p class="sub" style="margin:16px 0">${b.entries.length ? 'Nothing matches.' : ''}</p>`
      : view === 'grid' ? `<div class="ovgrid">${rows.map(([e, i]) => `<div class="ovcard">${thumb(e, i)}<input class="ovname" data-oe="${i}.label" value="${esc(e.label)}" aria-label="Name">${keyDiff(e) ? `<small class="okey diff" title="Detect finds it as this">${esc(e.key)}</small>` : ''}<div class="ovc-f">${vid(e, i)}<button class="x" data-orm="${i}" aria-label="Remove ${esc(e.label)}">×</button></div></div>`).join('')}</div>`
      : `<table class="ovt"><tr><th style="width:${isCard ? 52 : 60}px">Picture</th><th>Name</th><th>Video</th><th></th></tr>
        ${rows.map(([e, i]) => `<tr><td>${thumb(e, i)}</td>
          <td><input class="field sm" data-oe="${i}.label" value="${esc(e.label)}" style="width:100%;max-width:280px;min-width:110px" aria-label="Name">
            <label class="okey ${keyDiff(e) ? 'diff' : ''}">Detected as <input data-oe="${i}.key" value="${esc(e.key)}" aria-label="Detected key" placeholder="same as name"></label></td>
          <td>${vid(e, i)}</td><td style="text-align:right"><button class="rmx" data-orm="${i}" aria-label="Remove ${esc(e.label || 'entry')}" title="Remove from bundle">×</button></td></tr>`).join('')}</table>`}
    </div>
  </div>`;
  wireProfile('ov');
  const saved = () => flashSaved();
  $$('[data-ob]').forEach(x => x.onclick = () => { u.ovBundle = +x.dataset.ob; u.ovQ = ''; u.ovF = ''; render(); });
  $$('[data-obm]').forEach(x => x.onclick = e => { e.stopPropagation(); const i = +x.dataset.obm, bb = OV_BUNDLES[i];
    pop(x, [{ label:'Duplicate bundle', run: () => { OV_BUNDLES.splice(i + 1, 0, { ...JSON.parse(JSON.stringify(bb)), name: bb.name + ' copy' }); u.ovBundle = i + 1; render(); toast('Duplicated – media copied into its own folder'); } },
      { label:'Delete bundle', danger:true, sep:true, run: () => confirmBox('Delete bundle?', `<b>${esc(bb.name)}</b> leaves the profile. Its media files stay on disk.`, 'Delete', () => { OV_BUNDLES.splice(i, 1); u.ovBundle = 0; render(); toast('Bundle deleted'); }) }]); });
  $('#obNew').onclick = () => { OV_BUNDLES.push({ name:'New bundle', kind:'heroes', entries:[] }); u.ovBundle = OV_BUNDLES.length - 1; render(); $('#obName').select(); };
  $('#obName').onchange = e => { b.name = e.target.value.trim() || b.name; render(); saved(); };
  const oq = $('#ovQ'); oq.oninput = () => { u.ovQ = oq.value; const pos = oq.selectionStart; render(); const n = $('#ovQ'); n.focus(); n.setSelectionRange(pos, pos); };
  $$('[data-of]').forEach(x => x.onclick = () => { u.ovF = x.dataset.of; render(); });
  $$('[data-ovv]').forEach(x => x.onclick = () => { u.ovView = x.dataset.ovv; render(); });
  const ei = $('#oeEmpty'); if (ei) ei.onclick = () => openImport();
  $('#oeAdd').onclick = () => { b.entries.unshift({ key:'', label:'', image:'', video:'' }); u.ovQ = ''; u.ovF = ''; u.ovView = 'list'; render(); $('[data-oe="0.label"]').focus(); };
  const openImport = (dirs = []) => modal(`<h2>Import</h2>
    <p class="steps"><b>1 · Choose folders</b><span>→</span>2 · Check matches</p>
    <p class="sub" style="margin:0 0 14px">Pictures and videos are matched to ${b.kind === 'items' ? 'items' : 'heroes'} by file name: <b>Aleister.png</b> and <b>aleister_pick.webm</b> both go to Aleister. New names can become new ${b.kind === 'items' ? 'items' : 'heroes'}. Nothing changes until you confirm.</p>
    <div class="lbl">Folders</div>
    <div class="impdirs">${dirs.map((d, k) => `<div class="impdir"><span title="${esc(d)}">${esc(d)}</span><button class="rmx" data-idx="${k}" aria-label="Remove this folder">×</button></div>`).join('')}
      <button class="btn line sm" id="impPick" type="button">${dirs.length ? '+ Add another folder' : 'Choose a folder…'}</button></div>
    <p class="sub" style="font-size:12px;margin:8px 0 0">Pictures and videos can be in one folder or in separate ones.</p>
    <div class="mfoot"><button class="btn ghost" onclick="closeModal()">Cancel</button><button class="btn pri" id="impGo" ${dirs.length ? '' : 'disabled'}>Next: check matches →</button></div>`, () => {
      $('#impPick').onclick = async () => { const pth = await choosePath({ kind:'folder', title:'Choose a folder of pictures or videos', hint:'Files are matched to heroes by name.' }); if (pth && !dirs.includes(pth)) openImport([...dirs, pth]); };
      $$('[data-idx]').forEach(x => x.onclick = () => openImport(dirs.filter((d, k) => k !== +x.dataset.idx)));
      $('#impGo').onclick = () => assetImportReview(b, dirs, () => { render(); saved(); }, () => openImport(dirs), u); });
  $('#oeImp').onclick = () => openImport();
  $$('[data-oe]').forEach(el => el.onchange = () => { const [i, k] = el.dataset.oe.split('.'); const e = b.entries[+i]; e[k] = el.value.trim(); if (k === 'label' && !e.key) e.key = e.label; if (k === 'key' && !e.key) e.key = e.label; render(); saved(); });
  $$('[data-oi]').forEach(x => x.onclick = () => pickImage((url, name) => { const e = b.entries[+x.dataset.oi]; e.image = 'assets/' + name; e.src = url; render(); saved(); }));
  const picOf = i => { const el = $(`[data-oi="${i}"]`); if (!el) return ''; const c = el.cloneNode(true); c.querySelector('.vbadge')?.remove(); return c.innerHTML; };
  $$('[data-ov]').forEach(x => x.onclick = () => { const i = +x.dataset.ov; videoPicker(b.entries[i], () => { render(); saved(); toast('Video added'); }, picOf(i), isCard, b.entries); });
  $$('[data-ovm]').forEach(x => x.onclick = ev => { ev.stopPropagation(); const i = +x.dataset.ovm, e = b.entries[i], pic = picOf(i);
    pop(x, [{ label:'Play preview', run: () => videoPreview(e, pic, isCard) },
      { label:'Replace…', run: () => videoPicker(e, () => { render(); saved(); toast('Video replaced'); }, pic, isCard, b.entries) },
      { label:'Remove video', danger:true, sep:true, run: () => { e.video = ''; render(); saved(); toast('Video removed'); } }]); });
  $$('[data-orm]').forEach(x => x.onclick = () => { const i = +x.dataset.orm, e = b.entries[i]; confirmBox('Remove entry?', `<b>${esc(e.label || e.key || 'This entry')}</b> leaves the bundle. Its files stay on disk.`, 'Remove', () => { b.entries.splice(i, 1); render(); saved(); }); });
};

/* =================================================================== match controller */
const openSeries = () => D().series.filter(s => !s.removed && !finished(s));
function newSetup(sid){ const { names } = studioScenes(), kept = S.lastScenes ? names.filter(n => S.lastScenes.includes(n)) : [];
  return { sid: sid || openSeries()[0]?.id || null, swap:false, all:names, scenes: kept.length ? kept : names.slice() }; }
function setupGame(sid){ S.setup = newSetup(sid); go('live'); }
function startGame(restore){
  const st = S.setup, s = ser(st.sid), n = nextN(s.id), key = s.id + '#' + n;
  if (restore && S.autosaves[key]) { S.live = S.autosaves[key]; delete S.autosaves[key]; S.setup = null; toast(`Game ${n} restored from autosave`); return go('live'); }
  delete S.autosaves[key];
  let aBlue = n % 2 === 1; if (st.swap) aBlue = !aBlue;
  S.lastScenes = st.scenes.slice();
  S.live = { sid:s.id, n, blue: aBlue ? s.a : s.b, red: aBlue ? s.b : s.a, scenes: st.scenes.slice(), detect:false, auto:true, detScene:0, stream:false,
    preview: st.scenes[0] || null, program:null, trans:'fade', dir:'left', ms:400, tx:null, stingCut:600, clickAir:false, sec:0, tab:'ctl', saved:0, stinging:false,
    snap:null, matchIds:[], winner:null, stopDetect:true, chosenMatch:0 };
  S.setup = null; toast(`Game ${n} created`); go('live');
}
function setupView(){
  autoImportScenes();
  if (!S.setup) { S.setup = newSetup(); if (S.tour._ovTried) refreshScenes(false); }
  const st = S.setup, list = openSeries(); if (st.sid && !list.some(x => x.id === st.sid)) st.sid = list[0]?.id || null;
  const s = st.sid && ser(st.sid);
  const n = s ? nextN(s.id) : 1; let aBlue = n % 2 === 1; if (st.swap) aBlue = !aBlue;
  const blue = s ? (aBlue ? s.a : s.b) : '', red = s ? (aBlue ? s.b : s.a) : '', auto = s && S.autosaves[s.id + '#' + n];
  const [sa, sb] = s ? score(s) : [0, 0], wins = s ? Math.ceil(s.bo / 2) : 0;
  const tn = tag => esc(team(tag)?.name || tag);
  const sideCard = (tag, sd) => { const w = tag === s.a ? sa : sb; return `<div class="cg-side ${sd}">${ini(tag, 52)}<span class="cg-sn"><span class="cg-lab">${sd === 'blue' ? 'Blue side' : 'Red side'}</span><b>${esc(tag)}</b><span class="sub">${tn(tag)}</span></span><span class="cg-w" title="Wins in this match">${w}<small>${w === 1 ? 'win' : 'wins'}</small></span></div>`; };
  $('#page').innerHTML = `<h2>Create game</h2>
  ${list.length ? `<div class="cg-wrap">
    <div class="cg-list"><div class="cg-lh"><span class="stn">1</span>Choose the match</div>
      ${list.map(x => { const [a, b] = score(x); return `<button class="cg-m ${x.id === st.sid ? 'on' : ''}" data-sid="${x.id}"><span class="row" style="gap:6px;flex-wrap:nowrap">${ini(x.a, 26)}<b>${esc(x.a)}</b><span class="sub">vs</span><b>${esc(x.b)}</b>${ini(x.b, 26)}</span><span class="sub">${a || b ? `${a}–${b} · ` : ''}Game ${nextN(x.id)} · BO${x.bo}</span></button>`; }).join('')}
      <button class="btn txt" style="margin-top:6px" onclick="go('newmatch')">+ New match</button></div>
    ${s ? `<div class="box cg">
      ${auto ? `<div class="banner" style="margin:0 0 18px">This game has an autosave at ${mmss(auto.sec)}.<span class="sp"></span><button class="btn pri sm" id="sRestore">Restore</button><button class="btn ghost sm" id="sFresh">Start fresh</button></div>` : ''}
      <div class="cg-k">Game ${n} <span class="sub">· BO${s.bo} · first to ${wins} wins${s.date ? ' · ' + niceDate(s.date) : ''}</span></div>
      <div class="cg-lh" style="margin-bottom:8px"><span class="stn">2</span>Check the sides</div><div class="cg-vs">${sideCard(blue, 'blue')}<button class="cg-swap" id="sSwap" title="Swap sides" aria-label="Swap sides">⇄<small>Swap</small></button>${sideCard(red, 'red')}</div>
      <div class="cg-row" style="flex-direction:column;gap:10px">
        <div class="row" style="justify-content:space-between;width:100%;flex-wrap:wrap;gap:6px 12px"><span class="cg-rl" style="width:auto"><span class="stn">3</span>Scenes${st.all.length ? ` <span style="font-weight:600;text-transform:none;letter-spacing:0">· ${st.scenes.length} of ${st.all.length} selected</span>` : ''}</span>
          ${st.all.length ? `<span class="ovlink" title="Scenes come from this Overlay Studio project and update when you open this page">Overlay project <b>${esc(S.tour.ovFrom)}</b><button class="btn txt" id="sImport">Change</button><button class="xbtn" id="sRefresh" title="Get the latest scenes" aria-label="Get the latest scenes">↻</button></span>` : '<button class="btn pri sm" id="sImport">Import from Overlay Studio</button>'}</div>
        ${st.all.length ? `<div class="scards">${st.all.map(nm => { const on = st.scenes.includes(nm); return `<button class="scard ${on ? 'on' : ''}" data-sc="${esc(nm)}" aria-pressed="${on}"><span class="scard-t"><iframe src="${frameSrc(nm)}" title="${esc(nm)}" tabindex="-1" loading="lazy"></iframe><i>${on ? '✓' : ''}</i></span><b>${esc(nm)}</b></button>`; }).join('')}</div>
          <p class="sub" style="margin:0;font-size:12px">Click a scene to turn it on or off for this game.</p>`
        : `<div class="sc-empty"><b>No scenes yet</b><span class="sub">1 Design and save scenes in Overlay Studio  ·  2 Import them here  ·  3 Pick the ones for this game</span></div>`}
      </div>
      <button class="btn pri lg cg-go" id="sStart" ${st.scenes.length ? '' : 'disabled'}>Create game ${n}</button>
    </div>` : '<div class="box cg empty"><p class="sub">Choose a match on the left.</p></div>'}
  </div>` : `<div class="box empty" style="max-width:520px"><b>No matches waiting</b><p class="sub">Every match is finished. Create a match to set up its first game.</p><button class="btn pri" onclick="go('newmatch')">+ New match</button></div>`}`;
  $$('[data-sid]').forEach(b => b.onclick = () => { st.sid = b.dataset.sid; st.swap = false; render(); });
  if (!s) return;
  $('#sSwap').onclick = () => { st.swap = !st.swap; render(); };
  $$('[data-sc]').forEach(c => c.onclick = () => { const nm = c.dataset.sc, on = st.scenes.includes(nm); st.scenes = on ? st.scenes.filter(x => x !== nm) : st.all.filter(x => x === nm || st.scenes.includes(x)); render(); });
  $('#sImport').onclick = openImportScenes;
  const rf = $('#sRefresh'); if (rf) rf.onclick = () => refreshScenes(true);
  fitMonitors();
  $('#sStart').onclick = () => startGame(false);
  const r = $('#sRestore'); if (r) { r.onclick = () => startGame(true); $('#sFresh').onclick = () => { delete S.autosaves[s.id + '#' + n]; render(); }; }
}
/* End & save stays locked until detection has seen the Summary screen (skipped if the profile has no Summary scene) */
const endReady = L => !DET_SCENE_IDS.includes('summary') || !!L.sawSummary;
function markScene(L, i){ L.detScene = i; if (DET_SCENE_IDS[i] === 'summary' && !L.sawSummary) { L.sawSummary = true; toast('Summary detected – End & save is unlocked'); } }
PAGES.live = () => {
  const L = S.live; if (!L) return setupView();
  const s = ser(L.sid), ago = (L.tick || 0) - L.saved;
  const ovMismatch = S.ovOpen !== S.tour.ovProfile, detMismatch = S.detOpen !== S.tour.detProfile;
  $('#page').innerHTML = `
  <div class="ctl-top">
    <div><div class="ttl"><span class="tblue">${esc(L.blue)}</span> <span class="sub">vs</span> <span class="tred">${esc(L.red)}</span></div>
      <div class="ctl-st">Game ${L.n} · BO${s.bo} · ${niceDate(s.date)}<i>·</i><b id="gClock" style="font-variant-numeric:tabular-nums">${mmss(L.sec)}</b><i>·</i>${L.detect && S.sim.detectLost ? '<span class="dot lost"></span><b style="color:#ff8f8f">No data for 14 s</b>' : `<span class="dot ${L.detect ? 'on' : ''}"></span>${L.detect ? 'Detecting' : 'Detect off'}`}<i>·</i><span id="asChip" title="A copy is saved every 10 s">Autosaved ${L.tick ? ago + 's ago' : '–'}</span></div></div>
    <div class="sp"></div>
    <span class="airst ${L.stream && L.program ? 'on' : ''}" role="status"><i></i>${L.stream && L.program ? `On air · <b>${esc(L.program)}</b>` : 'Nothing on air'}</span>
    <button class="btn ghost" id="endSave" ${endReady(L) ? '' : 'aria-disabled="true" title="Unlocks when detection sees the Summary screen"'}>End &amp; save</button>
  </div>
  ${detMismatch || ovMismatch ? `<div class="banner warnb">${detMismatch ? `Detection has <b>${esc(S.detOpen)}</b> open, this tournament uses <b>${esc(S.tour.detProfile)}</b>.<button class="btn pri sm" id="swDet">Switch</button>` : ''}${ovMismatch ? `Overlay Studio has <b>${esc(S.ovOpen)}</b> open, this tournament uses <b>${esc(S.tour.ovProfile)}</b>.<button class="btn pri sm" id="swOv">Switch</button>` : ''}</div>` : ''}
  <div class="tabs"><button class="tab ${L.tab==='ctl'?'on':''}" data-tab="ctl">Controller</button><button class="tab ${L.tab==='data'?'on':''}" data-tab="data">Live data</button></div>
  <div id="ctlBody">${L.tab === 'ctl' ? ctlView(L) : dataView(L)}</div>`;
  $$('[data-tab]').forEach(b => b.onclick = () => { L.tab = b.dataset.tab; render(); });
  $('#endSave').onclick = () => endReady(L) ? openEnd() : toast('End & save unlocks when detection sees the Summary screen');
  const sd = $('#swDet'); if (sd) sd.onclick = () => { S.detOpen = S.tour.detProfile; render(); toast('Detection switched profile'); };
  const so = $('#swOv'); if (so) so.onclick = () => { S.ovOpen = S.tour.ovProfile; render(); toast('Overlay Studio switched profile'); };
  if (L.tab === 'ctl') wireCtl(L);
  fitMonitors();
};
function ctlView(L){
  const pv = L.preview, pg = L.program, tx = SCENE_TX.find(x => x[0] === L.trans) || SCENE_TX[0];
  const txText = tx[1] + (['fade','fadeblack','slide'].includes(L.trans) ? ` · ${L.ms} ms` : L.trans === 'stinger' ? ` · cut ${L.stingCut} ms` : '');
  return `<div class="ctl">
    <div class="ctl-l"><div class="box detbar">
      <div class="dhead"><h3>Detection</h3><span class="row" style="gap:8px;font-size:12px;font-weight:700" title="Follow the game screen by itself">AUTO <button class="toggle ${L.auto?'on':''}" id="tAuto" aria-label="Auto follow"></button></span></div>
      <div class="dsteps">${DET_SCENES.map((d,i) => { const cur = L.detect && L.detScene === i, done = L.detect && i < L.detScene;
        return `<button class="dstep ${cur ? 'cur' : ''} ${done ? 'done' : ''}" data-det="${i}"><span class="dn">${done ? '✓' : i + 1}</span><span class="dl">${esc(d)}${cur ? `<small>${S.sim.detectLost ? 'Waiting for data' : L.auto ? 'Detecting now' : 'Held here'}</small>` : ''}</span></button>`; }).join('')}</div>
      <div class="dact"><button class="btn ${L.detect?'ghost':'line'}" id="tDet">${L.detect?'Stop detect':'Start detect'}</button><button class="btn ghost" id="tRef" title="Refresh detection" ${L.detect?'':'disabled'}>↻</button></div>
      ${L.detect && S.sim.detectLost ? `<div class="errbox"><span class="eic">!</span><span><b>No data for 14 s.</b> Detection Studio stopped sending. Check that it's open and the game is on screen. Scenes stay as they are until data comes back.</span><span class="eact"><button class="btn pri sm" id="tRestart">Restart detection</button></span></div>` : ''}
    </div>
    </div>
    <div class="box">
      <div class="scn-h"><h3>Scenes</h3><span class="sp"></span>${coChip()}</div>
      <div class="mon">
        <div class="scr pv"><span class="ml">PREVIEW</span>${L.pvTx && L.pvTx.from ? `<div class="lay old"><iframe src="${frameSrc(L.pvTx.from)}" title="Leaving"></iframe></div>` : ''}${pv ? `<div class="lay new" ${L.pvTx && !L.pvTx.started ? 'style="opacity:0"' : ''}><iframe src="${frameSrc(pv)}" title="Preview"></iframe></div><span class="name">${esc(pv)}</span>` : '<div class="none">Pick a scene</div>'}<div class="blk"></div></div>
        <span class="monarrow" aria-hidden="true">→</span>
        <div class="scr pgm ${L.stream&&pg?'air':''}"><span class="ml">${L.stream && pg ? 'OUTPUT · ON AIR' : 'OUTPUT'}</span>${L.tx && L.tx.from ? `<div class="lay old"><iframe src="${frameSrc(L.tx.from)}" title="Leaving"></iframe></div>` : ''}${pg ? `<div class="lay new" ${L.tx && !L.tx.started ? 'style="opacity:0"' : ''}><iframe src="${frameSrc(pg)}" title="Output"></iframe></div><span class="name">${esc(pg)}</span>` : '<div class="none">Nothing on air</div>'}<div class="blk"></div>${L.stinging ? '<div class="stinger"></div>' : ''}</div>
      </div>
        <div class="pages">${L.scenes.map((p, i) => `<button class="pg ${p===pg&&L.stream?'pg-air':p===pv?'pv':''}" data-pg="${esc(p)}" title="${esc(p)}${i < 9 ? ' · key ' + (i + 1) : ''}"><span class="pg-t"><iframe src="${frameSrc(p)}" title="${esc(p)}" tabindex="-1" loading="lazy"></iframe>${i < 9 ? `<kbd>${i + 1}</kbd>` : ''}${p===pg&&L.stream ? '<em class="air">On air</em>' : p===pv ? '<em>Preview</em>' : ''}</span><span class="pg-n">${esc(p)}</span></button>`).join('')}</div>
      <div class="txbar txbot"><span class="tlab">Transition</span>
        <span class="txwrap"><button class="btn ghost sm" id="txOpen" aria-expanded="${!!L.txOpen}" aria-haspopup="dialog">${esc(txText)} ▾</button>
        ${L.txOpen ? `<div class="txpop" role="dialog" aria-label="Transition">
          <div class="txr"><span class="txl">Style</span><div class="seg">${SCENE_TX.map(([k,l,t]) => `<button data-tr="${k}" class="${L.trans===k?'on':''}" title="${t}">${l}</button>`).join('')}</div></div>
          ${L.trans==='slide' ? `<div class="txr"><span class="txl">From</span><span class="dir4">${[['left','←'],['up','↑'],['down','↓'],['right','→']].map(([d, a]) => `<button data-dir="${d}" class="${L.dir===d?'on':''}" title="Slide in from the ${d}" aria-label="From the ${d}">${a}</button>`).join('')}</span></div>` : ''}
          ${['fade','fadeblack','slide'].includes(L.trans) ? `<div class="txr"><span class="txl">Length</span><input class="field ms" id="ms" value="${L.ms}" aria-label="Transition length in ms"> <span class="sub">ms</span></div>` : ''}
          ${L.trans==='stinger' ? `<div class="txr"><span class="txl">Video</span><button class="btn txt" id="stFile" title="Choose the stinger video">📁 ${esc(S.stingerFile)}</button></div><div class="txr"><span class="txl">Cut at</span><input class="field ms" id="stCut" value="${L.stingCut}"> <span class="sub">ms</span></div>` : ''}
        </div>` : ''}</span>
        <span class="sp"></span>
        ${(() => { const live = L.stream && pv === pg; return `<button class="outbtn ${live ? 'live' : ''}" id="outBtn" data-act="${live ? 'clear' : 'out'}" ${!pv ? 'disabled' : ''} title="${live ? 'Take the scene off air' : 'Put the preview on air'}">${live
      ? `<span class="ob-k"><i></i>On air</span><span class="ob-n">${esc(pg)}</span><span class="ob-clr">Clear <kbd>Esc</kbd></span>`
      : `<span class="ob-k">Output ▶</span><span class="ob-n">${esc(pv || 'Pick a scene')}</span><kbd>Space</kbd>`}</button>`; })()}
      </div>
    </div>
  </div>`;
}
const DISPLAYS = ['Display 1 · 1920 × 1080 · this screen', 'Display 2 · 1920 × 1080'];
const CO_BG = [['black','Black','Plain black. Fine for full-screen graphics, or with a Luma Key filter in OBS.'],['magenta','Magenta','Pure magenta behind the overlay. Add a Color Key filter in OBS.'],['transparent','Transparent','See-through. In OBS, turn on "Allow transparency" in the window capture.']];
const coWhere = () => S.cout.mode === 'full' ? 'Display ' + (S.cout.display + 1) : 'Window';
function coChip(){ const c = S.cout;
  return `<span class="cowrap"><button class="cochip ${c.on ? 'on' : 'off'}" id="coOpen" aria-expanded="${!!S.live?.coOpen}" aria-haspopup="dialog"><i></i>${c.on ? `Clean output · ${coWhere()}` : 'Clean output off'} ▾</button>
  ${S.live?.coOpen ? `<div class="copop" role="dialog" aria-label="Clean output">
    <div class="co-h"><b>Clean output</b><span class="co-st ${c.on ? 'on' : ''}">${c.on ? 'Running' : 'Not running'}</span></div>
    <p class="sub co-p">The window with only the scene, for OBS to capture (Window Capture).</p>
    <div class="txr"><span class="txl">Show as</span><div class="seg"><button data-com="window" class="${c.mode==='window'?'on':''}">In a window</button><button data-com="full" class="${c.mode==='full'?'on':''}">Full screen</button></div></div>
    ${c.mode === 'full' ? `<div class="txr"><span class="txl">Monitor</span><select class="field" id="coDisp">${DISPLAYS.map((d, i) => `<option value="${i}" ${i===c.display?'selected':''}>${esc(d)}</option>`).join('')}</select></div>` : ''}
    <div class="co-f"><span class="sub">${esc(c.w + ' × ' + c.h)} · ${esc(CO_BG.find(b => b[0]===c.bg)[1])} background · <button class="btn txt" id="coSet">Change</button></span>
      <button class="btn ${c.on ? 'ghost' : 'pri'} sm" id="coRun">${c.on ? 'Stop' : 'Start clean output'}</button></div>
  </div>` : ''}</span>`; }
function wireCo(){ const L = S.live; if (!L) return;
  const o = $('#coOpen'); if (o) o.onclick = () => { L.coOpen = !L.coOpen; L.txOpen = false; render(); };
  $$('[data-com]').forEach(b => b.onclick = () => { S.cout.mode = b.dataset.com; render(); });
  const d = $('#coDisp'); if (d) d.onchange = e => { S.cout.display = +e.target.value; render(); };
  const r = $('#coRun'); if (r) r.onclick = () => { if (coLive()) { closeCleanOutput(); toast('Clean output stopped – OBS gets nothing'); } else if (openCleanOutput()) toast(`Clean output started · ${coWhere()}`); render(); };
  const st = $('#coSet'); if (st) st.onclick = () => { L.coOpen = false; go('settings'); }; }
function clearAir(L){ if (!L.program) return; L.tx = null; L.stream = false; L.program = null; L.clockOn = false; coSend({ type:'clear' }); render(); toast('Output cleared'); }
// the clean output: a real window (output.html) that shows only the on-air scene, for OBS to capture
let coWin = null;
const coLive = () => !!(coWin && !coWin.closed);
function coSrc(p){ return MEM_OV[S.tour?.ovFrom] ? 'player.html?layout=none&page=' + encodeURIComponent(p) : frameSrc(p); }
function coCfg(){ return { type:'cfg', w:S.cout.w, h:S.cout.h, bg:S.cout.bg, layout: MEM_OV[S.tour?.ovFrom] || null }; }
function coSend(m){ try { if (coLive()) coWin.postMessage(m, '*'); } catch {} }
function openCleanOutput(){ const c = S.cout; if (coLive()) { coWin.focus(); c.on = true; return true; }
  const sw = screen.width, sh = screen.height, x0 = screen.availLeft || 0, full = c.mode === 'full', left = x0 + (full && c.display === 1 ? sw : 0);
  coWin = window.open('output.html', 'nrelCleanOutput', full ? `popup,left=${left},top=0,width=${sw},height=${sh}` : `popup,left=${left + 80},top=80,width=960,height=540`);
  if (!coWin) { c.on = false; toast('The browser blocked the clean output window – allow pop-ups for this page'); return false; }
  c.on = true; return true; }
function closeCleanOutput(){ try { coWin?.close(); } catch {} coWin = null; S.cout.on = false; }
addEventListener('message', e => { if (e.data?.type !== 'clean-output' || e.data.event !== 'ready') return; coSend(coCfg());
  const L = S.live; if (L?.stream && L.program) coSend({ type:'take', page:L.program, src:coSrc(L.program), kind:'fade', ms:300 }); });
setInterval(() => { if (S.cout.on && !coLive()) { S.cout.on = false; coWin = null; if (S.page === 'live') render(); } }, 1000);
addEventListener('keydown', e => { const L = S.live; if (S.page !== 'live' || !L || L.tab !== 'ctl' || $('#scrim').classList.contains('show')) return;
  if (e.target.closest('input,select,textarea,[contenteditable]') || e.ctrlKey || e.metaKey || e.altKey) return;
  const o = $('#outBtn');
  if (/^[1-9]$/.test(e.key)) { const b = $$('[data-pg]')[+e.key - 1]; if (b) { e.preventDefault(); b.click(); } }
  else if (e.key === ' ' || (e.key === 'Enter' && !e.target.closest('button'))) { e.preventDefault(); if (o && !o.disabled && o.dataset.act === 'out') o.click(); }
  else if (e.key === 'Escape' && (L.txOpen || L.coOpen)) { L.txOpen = L.coOpen = false; render(); $('#txOpen, #coOpen')?.focus(); }
  else if (e.key === 'Escape' && !document.querySelector('.pop')) { if (L.program) clearAir(L); } });
addEventListener('mousedown', e => { const L = S.live; if (L?.txOpen && !e.target.closest('.txwrap')) { L.txOpen = false; render(); } if (L?.coOpen && !e.target.closest('.cowrap')) { L.coOpen = false; render(); } });
function refreshDetection(){ const L = S.live; if (!L) return;
  if (!L.detect) return toast('Detection is off');
  confirmBox('Refresh detection?', 'Detection restarts and sends the team names and players again. The game clock keeps running.', 'Refresh', () => { L.detScene = 0; toast('Detection refreshed – names and players sent again'); render(); }); }
function frameSrc(p){ if (MEM_OV[S.tour.ovFrom]) return 'player.html?layout=none&page=' + encodeURIComponent(p) + '" data-mem="' + esc(p); return 'player.html?tour=' + encodeURIComponent(S.tour.ovFrom || S.tour.id) + '&page=' + encodeURIComponent(p) + '&data=api/snapshot&poll=1000'; }
const SCENE_TX = [['cut','Cut','Switch instantly'],['fade','Fade','Cross-fade: the new scene fades in over the old one'],['fadeblack','Fade to black','The old scene fades to black, then the new scene fades up'],['slide','Slide','The new scene pushes the old one out'],['stinger','Stinger','Play the stinger video and switch under it']];
const TX_DIRS = [['up-left','↖'],['up','↑'],['up-right','↗'],['left','←'],null,['right','→'],['down-left','↙'],['down','↓'],['down-right','↘']];
const TX_V = { left:[-1,0], right:[1,0], up:[0,-1], down:[0,1], 'up-left':[-1,-1], 'up-right':[1,-1], 'down-left':[-1,1], 'down-right':[1,1] };
// plays the chosen transition on the Output screen; waits until the new scene has loaded so nothing flashes
async function runTx(L, w = 'pg'){
  const key = w === 'pv' ? 'pvTx' : 'tx', sel = w === 'pv' ? '.scr.pv' : '.scr.pgm', tx = L[key]; if (!tx) return;
  const parts = () => { const scr = $(sel); return scr ? { scr, oldL: scr.querySelector('.lay.old'), newL: scr.querySelector('.lay.new'), blk: scr.querySelector('.blk') } : null; };
  let P = parts(); if (!P || !P.newL) { L[key] = null; return; }
  await frameReady(P.newL.querySelector('iframe'));
  if (L[key] !== tx) return;
  P = parts(); if (!P || !P.newL) { L[key] = null; return; }
  const { scr, oldL, newL, blk } = P; tx.started = true;
  const post = (lay, m) => { try { lay.querySelector('iframe').contentWindow.postMessage(m, '*'); } catch {} };
  if (oldL && w === 'pg') post(oldL, { type:'hide' });
  post(newL, { type:'show', page: tx.to, animate: w !== 'pv' });
  const ms = Math.max(120, +tx.ms || 400), smooth = 'cubic-bezier(.4,0,.2,1)';
  const finish = () => { if (L[key] !== tx) return; L[key] = null;
    const of = oldL?.querySelector('iframe'), pk = framePark(); if (of && pk.moveBefore) { of.dataset.k = frameKey(of); try { pk.moveBefore(of, null); } catch {} }
    oldL?.remove(); newL.style.opacity = ''; newL.getAnimations().forEach(a => a.cancel()); if (blk) blk.style.opacity = 0; };
  const show = () => { newL.style.opacity = 1; };
  if (tx.kind === 'cut' || !oldL && tx.kind !== 'fade' && tx.kind !== 'fadeblack' && tx.kind !== 'slide' && tx.kind !== 'stinger') { show(); finish(); return; }
  if (tx.kind === 'fade') { newL.animate([{ opacity:0 }, { opacity:1 }], { duration: ms, easing: smooth, fill:'forwards' }); setTimeout(finish, ms + 20); return; }
  if (tx.kind === 'fadeblack') { const half = ms / 2;
    blk.animate([{ opacity:0 }, { opacity:1 }], { duration: half, easing:'ease-in', fill:'forwards' });
    setTimeout(() => { if (L[key] !== tx) return; show(); if (oldL) oldL.style.visibility = 'hidden';
      blk.animate([{ opacity:1 }, { opacity:0 }], { duration: half, easing:'ease-out', fill:'forwards' }); setTimeout(finish, half + 20); }, half); return; }
  if (tx.kind === 'slide') { const [x, y] = TX_V[tx.dir] || TX_V.left, ease = 'cubic-bezier(.77,0,.18,1)'; show();
    newL.animate([{ transform:`translate(${-x*100}%,${-y*100}%)` }, { transform:'translate(0,0)' }], { duration: ms, easing: ease });
    if (oldL) oldL.animate([{ transform:'translate(0,0)', filter:'brightness(1)' }, { transform:`translate(${x*35}%,${y*35}%)`, filter:'brightness(.35)' }], { duration: ms, easing: ease, fill:'forwards' });
    setTimeout(finish, ms + 20); return; }
  if (tx.kind === 'stinger') { const total = 1000, cut = Math.min(Math.max(+tx.cut || 600, 200), 900);
    const st = document.createElement('div'); st.className = 'stg'; st.innerHTML = '<i></i><i></i><i></i>'; scr.appendChild(st);
    [...st.children].forEach((b, k) => b.animate([{ transform:'translateX(-130%) skewX(-18deg)' }, { transform:'translateX(-4%) skewX(-18deg)', offset: cut / total }, { transform:'translateX(-4%) skewX(-18deg)', offset: Math.min(.95, cut / total + .08) }, { transform:'translateX(130%) skewX(-18deg)' }], { duration: total, delay: k * 45, easing:'cubic-bezier(.65,0,.35,1)', fill:'both' }));
    setTimeout(() => { if (L[key] === tx) { show(); if (oldL) oldL.style.visibility = 'hidden'; } }, cut + 45);
    setTimeout(() => { st.remove(); finish(); }, total + 140); return; }
  show(); finish();
}
function goAir(L, p){ if (!p || (p === L.program && !L.tx)) return;
  L.tx = { kind: L.trans, dir: L.dir, ms: L.ms, cut: L.stingCut, from: L.program, to: p }; L.program = p;
  if (L.stream) { L.clockOn = true; coSend({ type:'take', page:p, src:coSrc(p), kind:L.trans, ms:L.ms, dir:L.dir, cut:L.stingCut }); }
  render(); requestAnimationFrame(() => runTx(L)); }
function wireCtl(L){
  $('#tAuto').onclick = () => { L.auto = !L.auto; render(); };
  $('#tDet').onclick = () => { if (!L.detect && !S.paths.det) return needDetect(() => $('#tDet').click()); L.detect = !L.detect; toast(L.detect ? 'Detection started – team names and players sent' : 'Detection stopped'); render(); };
  $('#tRef').onclick = refreshDetection;
  const trs = $('#tRestart'); if (trs) trs.onclick = () => toast('Restarting detection – team names and players are sent again');
  $$('[data-det]').forEach(b => b.onclick = () => { markScene(L, +b.dataset.det); L.auto = false; render(); });
  $('#txOpen').onclick = () => { L.txOpen = !L.txOpen; L.coOpen = false; render(); }; wireCo();
  $$('[data-pg]').forEach(b => b.onclick = () => { const p = b.dataset.pg;
    if (p === L.preview && !L.pvTx) return;
    L.pvTx = { kind: L.trans, dir: L.dir, ms: L.ms, cut: L.stingCut, from: L.preview, to: p }; L.preview = p;
    render(); requestAnimationFrame(() => runTx(L, 'pv')); });
  $('#outBtn').onclick = e => { if (e.currentTarget.dataset.act === 'clear') return clearAir(L); if (!L.preview) return;
    if (!coLive()) { S.cout.mode = 'full'; if (openCleanOutput()) toast(`Clean output opened full screen · Display ${S.cout.display + 1}`); }
    L.stream = true; goAir(L, L.preview); render(); };
  $$('[data-tr]').forEach(b => b.onclick = () => { L.trans = b.dataset.tr; render(); });
  $$('[data-dir]').forEach(b => b.onclick = () => { L.dir = b.dataset.dir; render(); });
  const ms = $('#ms'); if (ms) ms.onchange = () => { L.ms = +ms.value || 0; render(); };
  const sc = $('#stCut'); if (sc) sc.onchange = () => { L.stingCut = +sc.value || 0; render(); };
  const sf = $('#stFile'); if (sf) sf.onclick = () => { S.stingerFile = S.stingerFile === 'stinger_nrel.webm' ? 'stinger_logo.mp4' : 'stinger_nrel.webm'; render(); toast('Stinger chosen – remembered for next time'); };
}
const sideOf = sd => (S.live.snap?.players || []).filter(p => p.team === sd || String(p.slot || '').startsWith(sd)).sort((a, b) => String(a.slot).localeCompare(String(b.slot)));
function snapBans(snap, sd){
  const b = snap?.bans || [];
  const fromBans = b.filter(x => x && typeof x === 'object' && (x.team === sd || x.side === sd)).map(x => x.hero || x.name || '');
  if (fromBans.length) return fromBans;
  const plain = (snap?.banned_heroes || []).map(x => typeof x === 'string' ? x : x?.hero || '');
  return sd === 'blue' ? plain.filter((_, i) => i % 2 === 0) : plain.filter((_, i) => i % 2 === 1);
}
const snapWinner = (snap, L) => snap?.team_summary?.blue?.result === 'win' ? L.blue : snap?.team_summary?.red?.result === 'win' ? L.red : null;
function slotName(slot, L){ const m = /^(blue|red)(\d)$/.exec(String(slot)); if (!m) return String(slot); const t = team(L[m[1]]); return t?.members[+m[2] - 1]?.ign || slot; }
/* design prototype: when Detection Studio isn't sending anything, the Live data tab shows a made-up game that moves with the clock */
function mockSnap(L){
  let seed = 0; for (const ch of L.blue + L.red + L.n) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = k => { let x = (seed + k * 2654435761) >>> 0; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; };
  const pool = HEROES.length ? HEROES : ['Airi','Aleister','Alice','Allain','Amily','Annette','Arduin','Arthur','Arum','Astrid','Ata','Aoi','Baldum','Bijan','Bright','Butterfly','Capheny','Chaugnar','Cresht'];
  const itemPool = ITEMS.length ? ITEMS.map(x => x.name || x) : ['Boots of speed','Omni arms','Medallion of troy','Frost cape','Aegis'];
  const used = new Set(), pickHero = k => { let i = Math.floor(rnd(k) * pool.length); while (used.has(i)) i = (i + 1) % pool.length; used.add(i); return pool[i]; };
  const bans = ['blue','red'].flatMap((sd, j) => [0,1,2,3].map(i => ({ team: sd, hero: pickHero(100 + j * 10 + i) })));
  const t = 300 + L.sec, min = t / 60;   // the made-up game starts 5 minutes in
  const players = ['blue','red'].flatMap((sd, j) => ROLES.map((r, i) => {
    const k = j * 5 + i, lead = sd === 'blue' ? 1.1 : 0.9, kills = Math.floor(min * (0.25 + rnd(k + 20) * 0.35) * lead), deaths = Math.floor(min * (0.15 + rnd(k + 30) * 0.25) / lead);
    const deadFor = (t + k * 7) % 53 < 9 ? 9 - (t + k * 7) % 53 : 0;
    return { team: sd, slot: sd + (i + 1), hero: pickHero(k), kda: { kills, deaths, assists: Math.floor(min * (0.3 + rnd(k + 40) * 0.5)) },
      gold: Math.round((min * (480 + rnd(k + 50) * 260)) * lead), alive: !deadFor, respawn_timer: deadFor || null,
      items: itemPool.slice(0).sort((a, b) => rnd(k + a.length) - rnd(k + b.length)).slice(0, Math.min(6, 1 + Math.floor(min / 3))) };
  }));
  const sum = sd => players.filter(p => p.team === sd).reduce((a, p) => ({ kills: a.kills + p.kda.kills, gold: a.gold + p.gold }), { kills: 0, gold: 0 });
  return { mock: true, scene: 'gameplay', phase: 'In game', duration_seconds: t, draft: {}, players, bans,
    team_summary: { blue: sum('blue'), red: sum('red') }, match_id: `${L.blue}-${L.red}-G${L.n}`, timestamp: new Date().toISOString().replace(/\.\d+Z$/, '') };
}
function dataView(L){
  if (!L.snap) L.snap = mockSnap(L);
  const s = L.snap, ts = s?.team_summary || {};
  const sceneName = DET_SCENES[DET_SCENE_IDS.indexOf(s.scene)] || s.scene || '–';
  const acting = (s.draft?.active_players || []).map(x => slotName(x, L)).join(', ') || '–';
  const dur = s.duration_seconds != null ? mmss(Math.round(s.duration_seconds)) : '–';
  const pl = sd => { const t = team(L[sd]), arr = sideOf(sd); return ROLES.map((r, i) => { const p = arr[i] || {}, k = p.kda || {}, its = (p.items || []).filter(Boolean).map(x => x.name || x);
    return `<tr><td class="sub">${roleL(r)}</td><td><b>${esc(t?.members[i]?.ign || p.name || '–')}</b></td>
      <td>${p.hero ? `<span class="row" style="gap:6px;flex-wrap:nowrap">${hc(p.hero,'sm')}${esc(p.hero)}</span>` : p.is_active ? '<span class="tag live">picking</span>' : `<span class="sub">${esc(p.pick_state && p.pick_state !== 'empty' ? p.pick_state : '—')}</span>`}</td>
      <td class="n">${k.kills ?? 0}/${k.deaths ?? 0}/${k.assists ?? 0}</td><td class="n">${((p.gold || 0)/1000).toFixed(1)}k</td>
      <td>${p.alive === false ? `<span class="dead">${p.respawn_timer ? p.respawn_timer + 's' : 'dead'}</span>` : p.hero ? 'alive' : '<span class="sub">—</span>'}</td><td><span class="chips">${its.map(itm).join('')}</span></td></tr>`; }).join(''); };
  return `<div class="strip">
    <div class="stat"><small>Scene</small><b style="font-size:15px">${esc(sceneName)}</b></div>
    <div class="stat"><small>Phase</small><b style="font-size:15px">${esc(s.phase || '–')}</b></div>
    <div class="stat"><small>Game clock</small><b>${dur}</b></div>
    <div class="stat"><small>Draft action</small><b style="font-size:15px">${esc(s.draft?.action && s.draft.action !== 'unknown' ? s.draft.action : '–')}</b></div>
    <div class="stat"><small>Draft timer</small><b>${s.draft?.seconds_remaining != null ? s.draft.seconds_remaining + 's' : '–'}</b></div>
    <div class="stat"><small>Acting</small><b style="font-size:15px">${esc(acting)}</b></div>
    <div class="stat"><small>Winner (MVP badge)</small><b style="font-size:15px">${esc(snapWinner(s, L) || '–')}</b></div>
  </div>
  <div class="vsbar"><div><div class="tblue" style="font-weight:800">${esc(L.blue)}</div><span class="sub">gold ${((ts.blue?.gold || 0)/1000).toFixed(1)}k</span></div>
    <div class="row" style="gap:16px"><span class="k tblue">${ts.blue?.kills ?? 0}</span><span class="sub">kills</span><span class="k tred">${ts.red?.kills ?? 0}</span></div>
    <div style="text-align:right"><div class="tred" style="font-weight:800">${esc(L.red)}</div><span class="sub">gold ${((ts.red?.gold || 0)/1000).toFixed(1)}k</span></div></div>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(480px,1fr))">
    ${['blue','red'].map(sd => { const bans = snapBans(s, sd); return `<div class="box"><div class="row" style="justify-content:space-between;margin-bottom:8px"><h3 class="${sd==='blue'?'tblue':'tred'}" style="margin:0">${sd} · ${esc(L[sd])}</h3><span class="row" style="gap:4px"><span class="sub">Bans</span>${[0,1,2,3].map(i => hc(bans[i] || '', 'sm ban')).join('')}</span></div>
      <table><tr><th></th><th>Player</th><th>Hero</th><th class="n">K/D/A</th><th class="n">Gold</th><th>Status</th><th>Items</th></tr>${pl(sd)}</table></div>`; }).join('')}
  </div>
  <p class="sub" style="margin-top:10px">Read from Detection Studio · ${esc(s.match_id || '')} · updated ${esc((s.timestamp || '').slice(11,19))}</p>`;
}
function preloadOutput(){ const L = S.live, pk = framePark(); if (!L || !pk.moveBefore || !L.preview || L.preview === L.program || S.page !== 'live') return;
  const tmp = document.createElement('div'); tmp.innerHTML = `<iframe src="${frameSrc(L.preview)}" title="Output" tabindex="-1"></iframe>`; const f = tmp.firstElementChild;
  const k = 'pg|' + f.getAttribute('src'); if ([...pk.children].some(x => x.dataset.k === k)) return; f.dataset.k = k; hookFrame(f); pk.appendChild(f); }
const scaleFrames = () => $$('.mon .scr, .scard-t, .pg-t').forEach(sc => { const k = `scale(${sc.clientWidth/1920})`; sc.querySelectorAll('iframe').forEach(f => f.style.transform = k); });
const monRO = window.ResizeObserver ? new ResizeObserver(() => scaleFrames()) : null;   // monitor resized without a window resize (layout, scrollbar)
function fitMonitors(){ preloadOutput(); if (monRO) { monRO.disconnect(); $$('.mon .scr').forEach(sc => monRO.observe(sc)); } setTimeout(settleMonitors, 0); $$('#page iframe, #framePark iframe').forEach(hookFrame); feedFrames(); scaleFrames(); }
function settleMonitors(){ const L = S.live; if (!L || S.page !== 'live') return;
  [['.mon .scr.pv', 'pvTx', L.preview, true], ['.mon .scr.pgm', 'tx', L.program, false]].forEach(([sel, key, page, reshow]) => {
    const scr = $(sel); if (!scr || L[key] || !page) return;
    const lay = scr.querySelector('.lay.new'), blk = scr.querySelector('.blk'), f = lay?.querySelector('iframe');
    if (blk) { blk.getAnimations().forEach(a => a.cancel()); blk.style.opacity = 0; }
    if (!lay || !f) return; lay.getAnimations().forEach(a => a.cancel()); lay.style.opacity = ''; lay.style.visibility = ''; lay.style.transform = '';
    if (reshow && f._shown !== page) frameReady(f).then(() => { if (!f.isConnected) return; f._shown = page; try { f.contentWindow.postMessage({ type:'show', page, animate:false }, '*'); } catch {} }); }); }
addEventListener('resize', fitMonitors);

/* live game: clock, autosave, and Detection Studio's live file once a second */
setInterval(async () => {
  const L = S.live; if (!L) return;
  if (L.clockOn) L.sec++;   // the game clock runs only while a scene is on air
  L.tick = (L.tick || 0) + 1; if (L.tick - L.saved >= 10) L.saved = L.tick;
  let real = null; try { const r = await fetch('api/snapshot', { cache:'no-store' }); if (r.ok) real = await r.json(); } catch {}
  if (real && !(real.players || []).some(p => p && p.hero)) real = null;   // an idle snapshot (detect not started) counts as no data
  if (!real) L.snap = mockSnap(L);   // design prototype: a made-up game keeps the Live data tab filled
  try { if (real) { L.snap = real;
    const id = L.snap.match_id; if (id && !L.matchIds.some(m => m.id === id)) L.matchIds.push({ id, at: L.sec });
    if (L.auto) { const i = DET_SCENE_IDS.indexOf(L.snap.scene); if (i >= 0 && i !== L.detScene) { const was = endReady(L); markScene(L, i); if (S.page === 'live' && (L.tab === 'ctl' || was !== endReady(L))) render(); } } } } catch {}
  tickClock();
  if (S.page === 'live' && L.tab === 'data') { const y = $('#view').scrollTop; $('#ctlBody').innerHTML = dataView(L); $('#view').scrollTop = y; }

}, 1000);
function tickClock(){ const L = S.live; if (!L) return; const c = $('#gClock'); if (c) c.textContent = mmss(L.sec); $('#lbClk').textContent = mmss(L.sec); const a = $('#asChip'); if (a && L.tick) a.textContent = `Autosaved ${L.tick - L.saved}s ago`; }

/* end & save */
function openEnd(){
  const L = S.live, snap = L.snap, found = L.matchIds, detWin = snapWinner(snap, L);
  if (L.winner === null && detWin) L.winner = detWin;
  if (L.chosenMatch >= found.length) L.chosenMatch = Math.max(0, found.length - 1);
  const dur = snap?.duration_seconds != null ? mmss(Math.round(snap.duration_seconds)) : mmss(L.sec);
  modal(`<h2>End &amp; save game ${L.n}</h2>
    ${found.length > 1 ? `<h3>Detected matches</h3><div class="mlist">${found.map((m, i) => `<label><input type="radio" name="dm" value="${i}" ${i===L.chosenMatch?'checked':''}> ${esc(m.id)} · seen at ${mmss(m.at)} ${i === found.length - 1 ? '<span class="tag">latest</span>' : ''}</label>`).join('')}</div>` : ''}
    <h3>Winner</h3>
    <div class="win"><button data-w="${esc(L.blue)}" class="b ${L.winner===L.blue?'on':''}" aria-pressed="${L.winner===L.blue}">${ini(L.blue, 40)}<span><small>BLUE SIDE</small>${esc(L.blue)}</span>${L.winner===L.blue ? '<em>Winner</em>' : ''}</button><button data-w="${esc(L.red)}" class="r ${L.winner===L.red?'on':''}" aria-pressed="${L.winner===L.red}">${ini(L.red, 40)}<span><small>RED SIDE</small>${esc(L.red)}</span>${L.winner===L.red ? '<em>Winner</em>' : ''}</button></div>
    ${detWin ? `<div class="hint">Filled in from the MVP badge. Check it before saving.</div>` : `<div class="hint" style="color:var(--mute)">Detection didn't see the Summary screen. Choose the winner.</div>`}
    <div class="row"><h3 style="margin:0">Duration</h3><input class="field" id="dur" value="${dur}" style="width:90px"></div>
    ${L.saveErr ? `<div class="errbox"><span class="eic">!</span><span><b>Couldn't save game ${L.n}.</b> The tournament folder is read-only. The game is still running and its autosave is kept, so nothing is lost.</span></div>` : ''}
    <div class="mfoot"><button class="btn txt" id="mDiscard" style="color:var(--red)">Close without saving</button><span style="flex:1"></span><button class="btn ghost" id="mCancel">Keep playing</button><button class="btn pri" id="mSave" ${L.winner?'':'disabled'}>${L.saveErr ? 'Try again' : 'Save game'}</button></div>`, () => {
    $$('[data-w]').forEach(b => b.onclick = () => { L.winner = b.dataset.w; openEnd(); });
    $$('[name=dm]').forEach(r => r.onchange = () => { L.chosenMatch = +r.value; openEnd(); });
    $('#mCancel').onclick = closeModal;
    $('#mDiscard').onclick = () => confirmBox('Close without saving?', `Game ${L.n} is kept as an autosave. Restore it next time you create game ${L.n}.`, 'Close game', () => { S.autosaves[L.sid + '#' + L.n] = L; S.live = null; toast('Game closed – autosave kept'); go('matchdetail', L.sid); });
    $('#mSave').onclick = () => {
      if (S.sim.saveFail) { L.saveErr = true; return openEnd(); }
      L.saveErr = false;
      const s = ser(L.sid), pl = sd => { const arr = sideOf(sd); return team(L[sd]).members.slice(0,5).map((m, i) => { const p = arr[i] || {}, k = p.kda || {}; return { role: ROLES[i], name: m.ign, hero: p.hero || '', k:k.kills || 0, d:k.deaths || 0, a:k.assists || 0, gold:p.gold || 0, score: +p.rating || 0, spell:'', ench:'', items: (p.items || []).map(x => x ? (x.name || x) : '').concat(['','','','','','']).slice(0,6) }; }); };
      const bans = sd => snapBans(snap, sd).concat(['','','','']).slice(0,4);
      const rec = { sid:s.id, n:L.n, blue:L.blue, red:L.red, win:L.winner, dur:$('#dur').value, date:s.date, edited:false, bans:{ blue:bans('blue'), red:bans('red') }, players:{ blue:pl('blue'), red:pl('red') } };
      const open = gamesOf(s.id).find(g => !g.win);
      if (open) Object.assign(open, rec); else D().games.push({ id:'g' + (++D().gid), ...rec });
      closeModal(); S.live = null; toast(`Game ${L.n} saved – ${L.winner} wins${L.detect ? ' · detection stopped' : ''}`); go('matchdetail', s.id);
    };
  });
}

/* =================================================================== real data from Tournament Manager's folders (read only) */
const baseName = p => String(p || '').split(/[\\/]/).pop();
function mapGame(g, i, db){
  const side = sd => (g[sd] && typeof g[sd] === 'object') ? g[sd] : (g.teams?.[sd] || {});
  let blue = g.blue_team || side('blue').team || side('blue').tag || (typeof g.blue === 'string' ? g.blue : '');
  let red = g.red_team || side('red').team || side('red').tag || (typeof g.red === 'string' ? g.red : '');
  const fm = /^(.+?)_vs_(.+?)_game(\d+)/.exec(g._file || '');
  if (!blue && fm) { blue = fm[1]; red = fm[2]; }
  const players = sd => { const arr = side(sd).players || (g.players || []).filter(p => p.team === sd || String(p.slot || '').startsWith(sd));
    return ROLES.map((r, j) => { const p = arr[j] || {}, k = p.kda || p; return { role: p.role || r, name: p.name || p.ign || '', hero: p.hero || '', k: +(k.kills ?? k.k ?? 0), d: +(k.deaths ?? k.d ?? 0), a: +(k.assists ?? k.a ?? 0), gold: +(p.gold || 0), score: +(p.score ?? p.rating ?? 0) || 0, spell: p.spell || '', ench: p.enchantment || p.ench || '', items: (p.items || []).map(x => x ? (x.name || x) : '').concat(['','','','','','']).slice(0,6) }; }); };
  const bansOf = sd => { const b = side(sd).bans || (g.bans && !Array.isArray(g.bans) ? g.bans[sd] : null) || (Array.isArray(g.bans) ? g.bans.filter(x => x && (x.team === sd || x.side === sd)) : []);
    return (b || []).map(x => typeof x === 'string' ? x : (x?.hero || '')).concat(['','','','']).slice(0,4); };
  let win = g.winner_team || g.winner || ''; if (win === 'blue') win = blue; if (win === 'red') win = red;
  const sec = g.duration_seconds ?? g.duration;
  let sid = g.series || g.series_id || g.match || '';
  if (!db.series.some(s => s.id === sid)) sid = db.series.find(s => [s.a, s.b].includes(blue) && [s.a, s.b].includes(red))?.id || '';
  return { id: 'g' + (i + 1), sid, n: +(g.game ?? g.game_number ?? (fm ? fm[3] : 1)), blue, red, win, dur: typeof sec === 'number' ? mmss(Math.round(sec)) : (sec || '00:00'),
    date: String(g.date || g.start || g.started_at || '').slice(0,10), edited: !!(g.edited || g.edited_by_hand), bans: { blue: bansOf('blue'), red: bansOf('red') }, players: { blue: players('blue'), red: players('red') } };
}
const matchKey = x => [x.a, x.b].sort().join('|') + '|' + x.date + '|' + x.bo;
// a match saved twice (same teams, day and format) shows as one match with all its games
function mergeSameMatches(db){
  const keep = {};
  db.series = db.series.filter(x => {
    if (x.removed) return true;
    const k = matchKey(x), first = keep[k];
    if (!first) { keep[k] = x; return true; }
    db.games.forEach(g => { if (g.sid === x.id) g.sid = first.id; });
    return false;
  });
  // number the games of a merged match 1, 2, 3… in the order they were played
  Object.values(keep).forEach(m => { const gl = db.games.filter(g => g.sid === m.id).sort((a, b) => (a.date + String(a.n).padStart(3)).localeCompare(b.date + String(b.n).padStart(3)));
    let k = 0; gl.filter(g => g.win).forEach(g => g.n = ++k); gl.filter(g => !g.win).forEach(g => g.n = ++k); });
}
function mapTour(t){
  const T = t.tournament || {}, folderName = baseName(t.folder);
  const pic = p => p ? `api/tm/file?t=${t.index}&p=${encodeURIComponent(p)}` : '';
  const db = newDb();
  db.teams = (t.teams || []).map(x => ({ tag: x.tag, id: x.tag, name: x.name || x.tag, color: `hsl(${hue(x.tag || '?')} 30% 35%)`, logo: pic(x.logo), logoPath: x.logo || '', removed: !!x.removed,
    members: (x.members || []).map(m => ({ ign: m.ign || '', name: m.name || '', role: m.role || 'top', photo: pic(m.photo) })) }));
  db.series = (t.series || []).map(s => ({ id: s.id, a: s.team_a, b: s.team_b, bo: s.best_of || 1, date: String(s.date || '').slice(0,10), removed: !!s.removed }));
  db.games = (t.games || []).map((g, i) => mapGame(g, i, db)); db.gid = db.games.length;
  mergeSameMatches(db);
  return { id: folderName.replace(/[^A-Za-z0-9 _.-]/g, '_'), name: T.name || folderName, game: T.game || 'ROV', start: T.start || '', end: T.end || '', folder: t.folder,
    logo: pic(T.logo), created: String(T.created_at || '').slice(0,10), detProfile: T.detect_profile ? baseName(T.detect_profile) : S.detOpen, ovProfile: T.overlay_profile ? baseName(T.overlay_profile) : 'Default', db, real: true };
}
// Sample tournament (made up, lives only in this page) so every screen has data to look at
function sampleTour(){
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)], int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const heroes = HEROES.length >= 20 ? HEROES : ['Florentino','Valhein','Murad','Nakroth','Tulen','Lauriel','Violet','Yorn','Alice','Krixi','Zata','Raz','Ryoma','Arum','Thane','Grakk','Liliana','Elsu','Hayate','Zuka','Veres','Yena','Ignis','Aya','Bijan','Qi','Omen','Maloch','Butterfly','Capheny'];
  const items = ITEMS.length ? ITEMS : [];
  const TEAMS = [
    ['BAC', 'Bacon Time', 205, 0.62], ['TLN', 'Talon Esports', 0, 0.58], ['FS', 'FullSense', 280, 0.55],
    ['EA', 'eArena', 30, 0.48], ['KS', 'King of Gamers', 140, 0.42], ['HN', 'Hydra Nexus', 330, 0.35]];
  const IGN = ['Nova','Kite','Blaze','Mochi','Tempo','Rush','Zen','Orbit','Fang','Pixel','Echo','Viper','Sky','Rook','Haze','Drift','Lynx','Bolt','Myth','Sage','Flux','Jinx','Frost','Ace','Rio','Taro','Noon','Pong','Kiwi','Dusk'];
  const db = newDb(); let ig = 0;
  db.teams = TEAMS.map(([tag, name, h]) => ({ tag, id: tag, name, color: `hsl(${h} 45% 38%)`, logo: '', logoPath: '', removed: false,
    members: ROLES.map(role => ({ ign: IGN[ig++ % IGN.length], name: '', role, photo: '' })) }));
  const power = Object.fromEntries(TEAMS.map(t => [t[0], t[3]]));
  // schedule: round robin pairs over December, later ones not played yet
  const pairs = [['BAC','HN'],['TLN','KS'],['FS','EA'],['BAC','KS'],['TLN','EA'],['FS','HN'],['BAC','EA'],['TLN','HN'],['FS','KS'],['BAC','TLN'],['EA','KS'],['FS','BAC']];
  const day = i => { const d = new Date(Date.UTC(2026, 11, 2 + i * 2)); return d.toISOString().slice(0, 10); };
  pairs.forEach(([a, b], i) => db.series.push({ id: 's' + (i + 1), a, b, bo: i >= 9 ? 5 : 3, date: day(i), removed: false }));
  const played = 9;                                    // matches 1–8 finished, 9 in progress, 10–12 not started
  db.series.forEach((m, i) => {
    if (i >= played) return;
    const need = Math.ceil(m.bo / 2); let wa = 0, wb = 0, n = 0;
    while (wa < need && wb < need && !(i === played - 1 && n === 2)) {
      n++; const aBlue = n % 2 === 1, blue = aBlue ? m.a : m.b, red = aBlue ? m.b : m.a;
      const pA = power[m.a] / (power[m.a] + power[m.b]), win = i === played - 1 ? (n === 1 ? m.a : m.b) : rnd() < pA ? m.a : m.b; win === m.a ? wa++ : wb++;
      const pool = heroes.slice().sort(() => rnd() - .5), bans = pool.splice(0, 8), mins = int(11, 23), secs = int(0, 59);
      const side = (tag, sd) => db.teams.find(t => t.tag === tag).members.map((mem, j) => { const won = win === tag, k = int(won ? 1 : 0, won ? 9 : 5), d = int(won ? 0 : 1, won ? 4 : 7), a = int(2, 12);
        return { role: mem.role, name: mem.ign, hero: pool.shift(), k, d, a, gold: int(7, 14) * 1000 + int(0, 999), score: +(5 + (won ? 2.5 : 0) + rnd() * 4).toFixed(1), spell: '', ench: '',
          items: items.length ? Array.from({ length: 6 }, () => pick(items)) : ['','','','','',''] }; });
      db.games.push({ id: 'g' + (++db.gid), sid: m.id, n, blue, red, win, dur: `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`, date: m.date, edited: false,
        bans: { blue: bans.slice(0, 4), red: bans.slice(4, 8) }, players: { blue: side(blue, 'blue'), red: side(red, 'red') } });
    }
  });
  return { id: 'sample', name: 'Winter Cup (Sample)', game: 'ROV', start: '2026-12-01', end: '2027-01-15', folder: '', logo: '', created: '2026-11-20',
    detProfile: DET_PROFILES[0], ovProfile: OV_PROFILES[0], db, real: false, sample: true };
}
async function loadHeroes(){
  let hz = await fetch('api/tm/heroes').then(r => r.ok ? r.json() : null).catch(() => null);
  if (!hz?.heroes?.length && window.NREL_WEB?.on) { const j = await fetch('asset/heroes.json').then(r => r.ok ? r.json() : null).catch(() => null); if (j) { hz = { ...j, folders: { pick: 'asset/pick' }, detect: 'Web version (simulated)' }; STATIC_PICS = true; } }
  if (hz) {
      hz.heroes.forEach(h => HERO_PIC[normName(h.name)] = h); HEROES = hz.heroes.map(h => h.name);
      hz.items.forEach(i => ITEM_PIC[normName(i.name)] = i); ITEMS = hz.items.map(i => i.name);
      S.paths.det = hz.detect || ''; if (hz.toursHome) S.paths.tours = hz.toursHome; S.paths.heroes = hz.heroes.length ? hz.folders.pick : '';
  }
  buildAssets();
}
async function loadReal(){
  if (window.NREL_WEB?.ready) await NREL_WEB.ready;   // web version: wait until sw.js answers the api/ calls
  try {
    await loadHeroes();
    const det = await fetch('api/tm/detect').then(r => r.ok ? r.json() : null).catch(() => null);
    if (det) {
      if (det.scenes?.length) { const on = det.scenes.filter(x => x.enabled !== false); DET_SCENES = on.map(x => x.name); DET_SCENE_IDS = on.map(x => x.id); }
      if (det.projects?.length) DET_PROFILES = det.projects.map(baseName);
      if (det.project) S.detOpen = baseName(det.project);
      if (det.asset_groups?.length) S.detGroups = det.asset_groups;
    }
    const tm = await fetch('api/tm/tours').then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
    S.tours = tm.tours.filter(t => t.ok).map(mapTour);
  } catch (e) { S.loadError = e.message; }
  S.tours.push(sampleTour());
  S.loading = false; render();
}
// for React components (store.ts → lib) and for onclick="…" attributes in page HTML
Object.assign(lib, { go, render, toast, confirmBox, pop, closePop, popAnchor: () => popEl?._anchor || null, choosePath, setSim, openTour, tourForm, revealFolder,
  addExisting, allTours, goBack, openOverlay, needDetect, esc });
Object.assign(window, { go, closeModal });
loadReal();
render();
