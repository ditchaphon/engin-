/* ROV overlay renderer — shared by the designer (index.html) and any player that shows the graphics on air.
 * Plain script, no build step. Exposes window.OverlayRenderer.
 *
 * Inputs
 *   layout : the project file the designer saves (project/project.json): {width,height,pages:[{id,name,dur,els:[...]}],heroes,items}
 *   data   : a ROV Detect snapshot (the JSON Detect writes), or an already-flat {key:value} map
 * Output
 *   HTML for one page, plus the entrance animation (keyframes) played on demand.
 *
 * Quick use in another system:
 *   const p = OverlayRenderer.createPlayer(document.getElementById('host'));
 *   p.setLayout(projectJson); p.setSnapshot(detectJson); p.show('Bottom player cards', {animate:true});
 */
(function (g) {
'use strict';
const VERSION = '1.0.0';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rgba = (h, a) => { const n = parseInt(String(h || '#FFFFFF').slice(1, 7), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const r2 = v => Math.round(v * 100) / 100;
const nk = s => String(s ?? '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '');
const SLOTS = ['blue1', 'blue2', 'blue3', 'blue4', 'blue5', 'red1', 'red2', 'red3', 'red4', 'red5'];

// ---------- data: ROV Detect snapshot -> flat binding keys ----------
let D = {};
const setData = flat => { D = flat && typeof flat === 'object' ? flat : {}; };
const numS = (k, v) => /(seconds_remaining|respawn_timer)$/.test(k) ? String(Math.max(0, Math.ceil(v))) : Number.isInteger(v) ? String(v) : String(+v.toFixed(2));
const mmss = s => { s = Math.max(0, Math.floor(s)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
function flatten(j) {
  const o = {}; if (!j || typeof j !== 'object') return o;
  const walk = (v, p) => {
    if (v === null || v === undefined) return;
    if (Array.isArray(v)) { if (v.every(x => x === null || typeof x !== 'object')) o[p] = v.filter(x => x != null && x !== '').join(', '); v.forEach((x, i) => walk(x, `${p}[${i}]`)); return; }
    if (typeof v === 'object') { for (const k in v) walk(v[k], p ? p + '.' + k : k); return; }
    o[p] = typeof v === 'number' ? numS(p, v) : String(v);
  };
  walk(j, '');
  const cnt = { blue: 0, red: 0 };
  (Array.isArray(j.players) ? j.players : []).forEach(p => {
    if (!p || typeof p !== 'object') return; const t = String(p.team || '').toLowerCase();
    const s = String(p.slot || (cnt[t] !== undefined ? t + (++cnt[t]) : '')).toLowerCase(); if (!s) return; const P = 'player.' + s + '.';
    for (const k in p) {
      const v = p[k]; if (v === null || v === undefined) continue;
      if (k === 'kda' && typeof v === 'object') { ['kills', 'deaths', 'assists'].forEach(x => { if (v[x] != null) { o[P + 'kda.' + x] = String(v[x]); o[P + x] = String(v[x]); } }); o[P + 'kda'] = [v.kills, v.deaths, v.assists].map(x => x ?? 0).join('/'); }
      else if (k === 'items' && Array.isArray(v)) v.forEach((it, i) => { if (it != null && it !== '') o[`${P}items[${i}]`] = typeof it === 'object' ? String(it.name ?? it.id ?? '') : String(it); });
      else if (typeof v !== 'object') o[P + k] = typeof v === 'number' ? numS(k, v) : String(v);
    }
  });
  // draft lists win over the per-player flags when the analyzer sends them
  const dr = j.draft && typeof j.draft === 'object' ? j.draft : {};
  const lst = a => Array.isArray(a) ? a.map(x => String(x).toLowerCase()) : null, act = lst(dr.active_players), nxt = lst(dr.next_players);
  SLOTS.forEach(s => { const id = o[`player.${s}.player_id`]; if (act && act.length) o[`player.${s}.is_active`] = String(act.includes(s) || act.includes(id)); if (nxt && nxt.length) o[`player.${s}.is_next`] = String(nxt.includes(s) || nxt.includes(id)); });
  const ts = j.team_summary && typeof j.team_summary === 'object' ? j.team_summary : {};
  for (const t of ['blue', 'red']) {
    if (ts[t] && typeof ts[t] === 'object') for (const k in ts[t]) { const v = ts[t][k]; if (v != null && typeof v !== 'object') o[`team.${t}.${k}`] = typeof v === 'number' ? numS(k, v) : String(v); }
    if (o[`team.${t}.kills`] === undefined) { let n = 0, any = false; for (let i = 1; i <= 5; i++) { const v = o[`player.${t}${i}.kills`]; if (v !== undefined) { n += +v || 0; any = true; } } if (any) o[`team.${t}.kills`] = String(n); }
  }
  if (!Array.isArray(j.banned_heroes) && Array.isArray(j.bans)) j.bans.forEach((b, i) => { if (b && b.hero) o[`banned_heroes[${b.slot ? b.slot - 1 : i}]`] = String(b.hero); });
  if (o['match.time'] === undefined && typeof j.duration_seconds === 'number') o['match.time'] = mmss(j.duration_seconds);
  if (typeof j.duration_seconds === 'number') o['match.duration_seconds'] = String(Math.floor(j.duration_seconds));
  return o;
}
// hero display names come from the hero catalog
function withDisplayNames(o) { for (const k in o) { const m = k.match(/^player\.(\w+)\.hero$/); if (m && o[`player.${m[1]}.hero_display`] === undefined) { const A = findAsset('heroes', o[k], 'Default'); o[`player.${m[1]}.hero_display`] = (A && A.label) || o[k]; } } return o; }
const fromSnapshot = j => withDisplayNames(flatten(j));

// ---------- hero / item image catalogs ----------
let HEROES = { profiles: [{ id: 'Default', name: 'Default', entries: [] }] }, ITEMS = { entries: [] }, AIX = null;
function setAssets(heroes, items) { if (heroes && Array.isArray(heroes.profiles)) HEROES = heroes; if (items && Array.isArray(items.entries)) ITEMS = items; AIX = null; }
function hasAssets(cat) { return cat === 'items' ? (ITEMS.entries || []).length > 0 : HEROES.profiles.some(p => (p.entries || []).length > 0); }
function reindex() {
  AIX = { items: new Map(), prof: {} };
  const idx = (m, e) => [e.key, ...String(e.aliases || '').split(',')].forEach(k => { k = nk(k); if (k && !m.has(k)) m.set(k, e); });
  HEROES.profiles.forEach(p => { const m = new Map(); (p.entries || []).forEach(e => idx(m, e)); AIX.prof[p.id] = m; });
  (ITEMS.entries || []).forEach(e => idx(AIX.items, e));
}
function findAsset(cat, key, prof) {
  if (!AIX) reindex(); const k = nk(key); if (!k) return null; if (cat === 'items') return AIX.items.get(k) || null;
  return (AIX.prof[prof] && AIX.prof[prof].get(k)) || (AIX.prof.Default && AIX.prof.Default.get(k)) || null;
}

// ---------- bindings: a layer's text / image / visibility / bar fill from a data key ----------
const NB = (target, field, o = {}) => ({ target, field, player: 'blue1', team: 'blue', custom: '', rule: 'Value', cmp: '', fmt: '{0}', miss: '—', fbMax: '30', banMax: '30', pickMax: '30', profile: 'Default', ...o });
const keyOf = b => b.field.startsWith('player.') ? `player.${b.player}.${b.field.slice(7)}` : b.field.startsWith('team.') ? `team.${b.team}.${b.field.slice(5)}` : b.field === 'custom.' ? b.custom : b.field;
function evalB(b) {
  const raw = D[keyOf(b)]; const has = raw !== undefined && raw !== ''; let pass = has;
  if (b.rule === 'Empty') pass = !has; else if (b.rule === 'IsTrue') pass = raw === 'true'; else if (b.rule === 'IsFalse') pass = raw !== 'true'; else if (b.rule === 'Equals') pass = has && String(raw) === b.cmp; else if (b.rule === 'NotEquals') pass = has && String(raw) !== b.cmp; else if (b.rule === 'Contains') pass = has && String(raw).toLowerCase().includes(String(b.cmp).toLowerCase());
  const val = has ? String(b.fmt ?? '{0}').split('{0}').join(raw) : b.miss; return { raw, has, pass, val: pass ? val : b.miss };
}
function fillMax(b) { const a = D['draft.action']; return parseFloat(b.field === 'draft.seconds_remaining' ? (a === 'ban' ? b.banMax : a === 'pick' ? b.pickMax : b.fbMax) : b.fbMax) || 30; }
function resolve(e, only) {
  let text = e.text, label = null, show = true, pct = e.ufill ?? 1, op = e.op ?? 1, akey = null, acat = 'heroes', aprof = 'Default';
  for (const b of only || e.binds || []) {
    const r = evalB(b);
    if (b.target === 'Text') { text = r.val; if (r.pass && r.has && /^(player\.hero$|banned_heroes)/.test(b.field)) { const A = findAsset('heroes', r.raw, b.profile); if (A && A.label) text = String(b.fmt ?? '{0}').split('{0}').join(A.label); } }
    else if (b.target === 'Asset') { label = r.val; if (!(r.pass && r.has)) { label = ''; if (b.empty === 'hide') show = false; } else { akey = r.raw; acat = /items/.test(keyOf(b)) ? 'items' : 'heroes'; aprof = b.profile || 'Default'; const A = findAsset(acat, akey, aprof); if (A && A.label) label = A.label; } }
    else if (b.target === 'Visible') { if (!r.pass || (b.rule === 'Value' && (r.raw === 'false' || r.raw === '0'))) show = false; }
    else if (b.target === 'Fill') { if (r.has) pct = Math.max(0, Math.min(1, parseFloat(r.raw) / fillMax(b))); }
    else if (b.target === 'Opacity') { if (r.has) { let v = parseFloat(r.raw); if (v > 1) v /= 100; if (!isNaN(v)) op = Math.max(0, Math.min(1, v)); } }
  }
  return { text, label, show, pct, op, akey, acat, aprof };
}

// ---------- animation: keyframes on position offset, scale, rotation, opacity ----------
const FPS = 30, rt = t => Math.round(t * FPS) / FPS;
const AP = ['pos', 'sc', 'ro', 'op'], APD = { pos: [0, 0], sc: 1, ro: 0, op: 1 };
const EZ = { linear: u => u, in: u => u * u * u, out: u => 1 - (1 - u) ** 3, inout: u => u < .5 ? 4 * u * u * u : 1 - ((-2 * u + 2) ** 3) / 2, hold: () => 0 };
const EZN = { linear: 'Linear', in: 'Ease in', out: 'Ease out', inout: 'Ease in-out', hold: 'Cut' };
const lerp = (a, b, u) => Array.isArray(a) ? a.map((x, i) => x + ((b[i] ?? x) - x) * u) : a + (b - a) * u;
function kval(ks, t) {
  if (!ks || !ks.length) return null; if (t <= ks[0].t) return ks[0].v;
  for (let i = 0; i < ks.length - 1; i++) { const a = ks[i], b = ks[i + 1]; if (t < b.t) { const u = (t - a.t) / ((b.t - a.t) || 1); return lerp(a.v, b.v, (EZ[a.e] || EZ.linear)(u)); } }
  return ks[ks.length - 1].v;
}
const kfs = (e, p) => e && e.kf && Array.isArray(e.kf[p]) && e.kf[p].length ? e.kf[p] : null;
const hasAnim = e => !!(e && e.kf && AP.some(p => kfs(e, p)));
const anyAnim = p => !!(p && p.els.some(hasAnim));
function aval(e, p, t) { const v = kval(kfs(e, p), t); return v == null ? APD[p] : v; }
// scene length = where its last animation ends (2 s when nothing is animated)
const pdur = p => { let end = 0; if (p && p.els) p.els.forEach(e => AP.forEach(k => { const ks = kfs(e, k); if (ks) end = Math.max(end, ks[ks.length - 1].t); })); return end > 0 ? Math.max(.1, end) : 2; };
function animCSS(e, t) {
  const [dx, dy] = aval(e, 'pos', t), s = aval(e, 'sc', t), r = (+e.rot || 0) + aval(e, 'ro', t);
  return { tf: `translate(${r2(dx)}px,${r2(dy)}px) rotate(${r2(r)}deg) scale(${r2((e.sx ?? 1) * s)},${r2((e.sy ?? 1) * s)})`, op: aval(e, 'op', t) };
}
function applyAnim(root, p, t) {
  if (!root || !p) return;
  for (const e of p.els) { if (!hasAnim(e)) continue; const n = root.querySelector(`[data-id="${e.id}"]`); if (!n) continue; const a = animCSS(e, t); n.style.transform = a.tf; n.style.opacity = Math.round(Math.max(0, (+n.dataset.op || 0) * a.op) * 1000) / 1000; }
}

// ---------- render: nested HTML (a group holds its layers, so group animation moves them) ----------
function chMap(p) { const m = { _: [] }; p.els.forEach(e => { const k = e.parent || '_'; (m[k] = m[k] || []).push(e); }); return m; }
// empty image / video slot: faint icon in the middle, the detected name underneath
const PH_IMG = '<svg class="ph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 17-5-5-9 8"/></svg>';
const PH_VID = '<svg class="ph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="m10 9 5 3-5 3z"/></svg>';
function media(e, fit) { if (!e.src) return null; if (e.media === 'image') return `<img src="${esc(e.src)}" alt="" style="object-fit:${fit}">`; if (e.media === 'video') return `<video src="${esc(e.src)}" autoplay muted playsinline${e.loop ? ' loop' : ''} style="object-fit:${fit}"></video>`; return null; }
// out=true: on-air rendering (layers hidden by data are left out); out=false: designer (shown faint)
function elHTML(e, ox, oy, kidsHTML, out) {
  const R = resolve(e); if (out && !R.show) return '';
  const fit = e.fit || (e.keep ? 'contain' : 'fill'), op = R.show ? R.op : .25;
  let st = `left:${e.x - ox}px;top:${e.y - oy}px;width:${e.w}px;height:${e.h}px;opacity:${op};--op:${R.op};--pc:${e.pc}s;`;
  if (e.rot || e.sx !== 1 || e.sy !== 1) st += `transform:rotate(${e.rot || 0}deg) scale(${e.sx ?? 1},${e.sy ?? 1});`;
  if (e.shape === 'ellipse' && e.kind !== 'group') st += 'border-radius:50%;'; else if (e.rad && e.kind !== 'group') st += `border-radius:${e.rad}px;`;
  if (e.sh) st += `filter:drop-shadow(0 ${+e.shy || 0}px ${+e.shb || 0}px ${rgba(e.shc || '#000000', e.sha ?? .5)});`;
  let cls = 'el', inner = ''; const col = rgba(e.color, e.ca ?? 1), stroke = e.sw > 0 ? rgba(e.scol || '#FFFFFF', e.sca ?? 1) : '';
  if (e.pulse && R.show) cls += ' pulse';
  if (e.kind === 'group') { cls += ' g'; inner = kidsHTML || ''; }
  else if (e.kind === 'text') {
    cls += ' t'; const ff = e.fontUrl ? `"up${e.id}"` : e.fontCustom ? `"${e.fontCustom}"` : e.font && e.font !== '(Default)' ? `"${e.font}"` : '';
    st += `font-size:${e.size}px;color:${col};font-weight:${e.fw ?? 700};letter-spacing:${+e.ls || 0}px;justify-content:${{ left: 'flex-start', center: 'center', right: 'flex-end' }[e.align] || 'center'};${e.up ? 'text-transform:uppercase;' : ''}${ff ? `font-family:${esc(ff)},"Barlow Condensed","Kanit",sans-serif;` : ''}${stroke ? `-webkit-text-stroke:${e.sw}px ${stroke};paint-order:stroke fill;` : ''}`; inner = esc(R.text ?? '');
  }
  else if (e.kind === 'progress') { st += `background:#ffffff22;`; inner = `<div style="width:${R.pct * 100}%;height:100%;background:${col}"></div>`; }
  else if (e.kind === 'model') { cls += ' i'; st += `background:radial-gradient(circle at 50% 40%,${rgba(e.color, (e.ca ?? 1) * .7)},#05080f 70%);font-size:20px;`; inner = `3D · ${esc(R.label ?? (e.asset || 'model'))}`; }
  else {
    const A = R.akey ? findAsset(R.acat, R.akey, R.aprof) : null; const m = A && A.video && e.media === 'video' ? `<video src="${esc(A.video)}" autoplay muted playsinline loop style="object-fit:${fit}"></video>` : A && A.src ? `<img src="${esc(A.src)}" alt="" style="object-fit:${fit}">` : media(e, fit);
    if (m) inner = m; else if (e.media === 'solid' || !e.media) st += `background:${col};`;
    else { cls += ' i'; st += `background:${e.media === 'video' ? '#000' : `linear-gradient(160deg,${rgba(e.color, .4 * (e.ca ?? 1))},#0b1220 70%)`};font-size:${Math.max(12, Math.min(26, e.w / 5))}px;`; inner = (e.media === 'video' ? PH_VID : PH_IMG) + `<span>${esc(R.label ?? (e.media === 'video' ? 'Video' : 'Image'))}</span>`; }
  }
  if (stroke && e.kind !== 'text' && e.kind !== 'group') st += `outline:${e.sw}px solid ${stroke};outline-offset:-${e.sw}px;`;
  if (!R.show) cls += ' bh';
  return `<div class="${cls}" data-id="${e.id}" data-op="${op}" style="${st}">${inner}</div>`;
}
function pageHTML(p, out) {
  const m = chMap(p);
  const walk = (k, ox, oy) => (m[k] || []).map(e => { if (e.vis === false) return ''; const gp = e.kind === 'group'; const inner = walk(e.id, gp ? e.x : ox, gp ? e.y : oy); return gp ? elHTML(e, ox, oy, inner, out) : elHTML(e, ox, oy, '', out) + inner; }).join('');
  return walk('_', 0, 0);
}

// ---------- the styles every overlay layer needs ----------
const CSS = `.el{position:absolute;font-family:"Barlow Condensed","Kanit",sans-serif;font-weight:700;overflow:hidden;transform-origin:50% 50%;box-sizing:border-box}
.el img,.el video{position:absolute;inset:0;width:100%;height:100%;object-fit:fill}
.el.t{display:flex;align-items:center;white-space:nowrap;line-height:1}
.el.g{overflow:visible;pointer-events:none}
.el.i{display:flex;align-items:flex-end;justify-content:center;padding-bottom:4%;color:#fff;text-transform:uppercase;letter-spacing:.04em}
.el.i svg.ph{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);width:min(38%,72px);height:auto;opacity:.3;pointer-events:none}.el.i span{position:relative}
.el.pulse{animation:orPulse var(--pc,1s) ease-in-out infinite alternate}
@keyframes orPulse{to{opacity:calc(var(--op,1)*.25)}}
@media (prefers-reduced-motion:reduce){.el.pulse{animation:none}}`;
function injectCSS(doc) { doc = doc || document; if (doc.getElementById('overlay-renderer-css')) return; const s = doc.createElement('style'); s.id = 'overlay-renderer-css'; s.textContent = CSS; doc.head.appendChild(s); }

// ---------- player: everything a host page needs to show the graphics ----------
function createPlayer(host, opts = {}) {
  injectCSS(host.ownerDocument);
  const stage = host.ownerDocument.createElement('div');
  stage.style.cssText = 'position:absolute;left:0;top:0;transform-origin:0 0;overflow:hidden';
  host.appendChild(stage);
  let layout = null, cur = null, t = 0, raf = 0, visible = true;
  const fit = () => { if (!layout) return; const W = layout.width || 1920, H = layout.height || 1080, w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight, s = opts.scale ?? Math.min(w / W, h / H); stage.style.width = W + 'px'; stage.style.height = H + 'px'; stage.style.transform = `scale(${s})`; stage.style.left = Math.max(0, (w - W * s) / 2) + 'px'; stage.style.top = Math.max(0, (h - H * s) / 2) + 'px'; };
  const draw = () => { if (!cur) { stage.innerHTML = ''; return; } stage.innerHTML = pageHTML(cur, true); applyAnim(stage, cur, t); stage.style.visibility = visible ? 'visible' : 'hidden'; };
  const findPage = ref => layout && (layout.pages.find(p => p.id === ref) || layout.pages.find(p => p.name === ref)) || null;
  const api = {
    setLayout(o) { if (!o || !Array.isArray(o.pages)) throw new Error('Layout needs pages.'); layout = o; setAssets(o.heroes, o.items); if (cur) cur = findPage(cur.id) || null; fit(); draw(); return api; },
    setSnapshot(j) { setData(fromSnapshot(j)); draw(); return api; },
    setData(flat) { setData(flat); draw(); return api; },
    pages() { return layout ? layout.pages.map(p => ({ id: p.id, name: p.name })) : []; },
    show(ref, { animate = true } = {}) { cancelAnimationFrame(raf); cur = findPage(ref); visible = true; if (!cur) { draw(); return false; } const d = pdur(cur); t = animate && anyAnim(cur) ? 0 : d; draw(); if (t < d) { const start = performance.now(); const tick = now => { t = Math.min(d, (now - start) / 1000); applyAnim(stage, cur, t); if (t < d) raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); } return true; },
    hide() { cancelAnimationFrame(raf); visible = false; stage.style.visibility = 'hidden'; return api; },
    fit, element: stage,
  };
  if (!opts.noResize) addEventListener('resize', fit);
  return api;
}

g.OverlayRenderer = { VERSION, esc, rgba, nk, SLOTS, setData, getData: () => D, flatten, fromSnapshot, withDisplayNames, setAssets, findAsset, hasAssets, NB, keyOf, evalB, fillMax, resolve, FPS, rt, AP, APD, EZ, EZN, kval, kfs, hasAnim, anyAnim, aval, pdur, animCSS, applyAnim, chMap, media, elHTML, pageHTML, CSS, injectCSS, createPlayer };
})(window);
