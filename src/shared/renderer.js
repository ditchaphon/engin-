/* ROV overlay renderer — shared by the designer (studio.html) and any player that shows the graphics on air.
 * ES module. The build also makes renderer.js (a plain script that sets window.OverlayRenderer) for other systems.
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
/** hero bundles (Overlays Asset) a layer can take its picture from: [{id, name}] */
function assetProfiles() { return HEROES.profiles.map(p => ({ id: p.id, name: p.name || p.id })); }
function hasAssets(cat) { return cat === 'items' ? (ITEMS.entries || []).length > 0 : HEROES.profiles.some(p => (p.entries || []).length > 0); }
function reindex() {
  AIX = { items: new Map(), prof: {} };
  const idx = (m, e) => [e.key, ...String(e.aliases || '').split(',')].forEach(k => { k = nk(k); if (k && !m.has(k)) m.set(k, e); });
  HEROES.profiles.forEach(p => { const m = new Map(); (p.entries || []).forEach(e => idx(m, e)); AIX.prof[p.id] = m; });
  (ITEMS.entries || []).forEach(e => idx(AIX.items, e));
}
// a bound value that is itself a picture address (team logo, player photo sent by Tournament Manager)
const assetUrl = v => /^(data:image\/|blob:|https?:\/\/|\/|asset\/|api\/)/i.test(String(v || '')) ? String(v) : '';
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
const pdur = p => { let end = 0; if (p && p.els) p.els.forEach(e => { AP.forEach(k => { const ks = kfs(e, k); if (ks) end = Math.max(end, ks[ks.length - 1].t); }); (e.events || []).forEach(ev => { if (ev.on === 'start') end = Math.max(end, evLen(ev)); }); }); return end > 0 ? Math.max(.1, end) : 2; };

// ---------- element transitions played on events ----------
// e.events = [{ on, other, play, fx, dir, dur, delay, dist, ease }]
//   on:   change | otherChange | empty | otherEmpty | start | end     (other = id of the watched layer)
//   play: in | out | outin        fx: fade | slide | pop | scale | wipe | blur        dir: right left up down up-right ...
const EV_ON = { change: 'When value changes', otherChange: 'When other value changes', empty: 'When value is empty', otherEmpty: 'When other value is empty', start: 'When scene starts', end: 'When scene ends' };
const EV_PLAY = { in: 'In', out: 'Out', outin: 'Out → In' };
const EV_FX = { fade: 'Fade', slide: 'Slide', pop: 'Pop', scale: 'Scale', wipe: 'Wipe', blur: 'Blur' };
const EV_DEF_PLAY = { change: 'outin', otherChange: 'outin', empty: 'out', otherEmpty: 'out', start: 'in', end: 'out' };
const FX_DIRS = { right: [1, 0], left: [-1, 0], down: [0, 1], up: [0, -1], 'down-right': [1, 1], 'down-left': [-1, 1], 'up-right': [1, -1], 'up-left': [-1, -1] };
const EZCSS = { linear: 'linear', in: 'cubic-bezier(.55,0,1,.45)', out: 'cubic-bezier(0,.55,.45,1)', inout: 'cubic-bezier(.65,0,.35,1)', hold: 'steps(1,end)' };
const evPlay = ev => ev.play || EV_DEF_PLAY[ev.on] || 'in';
const evLen = ev => (Math.max(0, +ev.delay || 0) + Math.max(.05, +ev.dur || .5) * (evPlay(ev) === 'outin' ? 2 : 1));
function newEvent(on = 'start') { return { on, other: '', play: EV_DEF_PLAY[on], fx: 'fade', dir: 'right', dur: .5, delay: 0, dist: 120, ease: 'out' }; }
// the data a layer shows (raw values of its data rules); '' when it has no data or data hides it
function evValue(e) { try { if (!e.binds || !e.binds.length) return ''; if (!resolve(e).show) return ''; return e.binds.map(b => { const r = evalB(b); return r.has && r.pass ? String(r.raw) : ''; }).join('|').replace(/^\|+$/, ''); } catch { return ''; } }
function eventVals(p) { const m = {}; if (p && p.els) p.els.forEach(e => { m[e.id] = evValue(e); }); return m; }
// which events fire: data changes (before/after values) or scene start/end (kinds = ['start'] / ['end'])
function eventPlan(p, before, after, kinds) {
  const out = []; if (!p || !p.els) return out;
  for (const e of p.els) for (const ev of (e.events || [])) {
    let hit = false;
    if (ev.on === 'start' || ev.on === 'end') hit = !!kinds && kinds.includes(ev.on);
    else if (!kinds && before && after) {
      const id = ev.on.startsWith('other') ? ev.other : e.id; if (!id || !(id in after)) continue;
      const b = before[id] ?? '', a = after[id] ?? '';
      hit = (ev.on === 'change' || ev.on === 'otherChange') ? (a !== '' && a !== b) : (a === '' && b !== '');
    }
    if (hit) out.push({ id: e.id, ev });
  }
  return out;
}
function fxFrames(ev, out, node) {
  const d = +ev.dist || 120, [dx, dy] = FX_DIRS[ev.dir] || FX_DIRS.right, fx = ev.fx || 'fade';
  const op = node ? (getComputedStyle(node).opacity || '1') : '1';
  const show = { opacity: op, translate: '0px 0px', scale: '1', clipPath: 'inset(0 0 0 0)', filter: 'blur(0px)' };
  let hide;
  if (fx === 'slide') { const s = out ? 1 : -1; hide = { translate: `${s * dx * d}px ${s * dy * d}px` }; }   // slide moves only; no fade
  else if (fx === 'scale') hide = { opacity: 0, scale: '.6' };
  else if (fx === 'blur') hide = { opacity: 0, filter: 'blur(16px)' };
  else if (fx === 'wipe') { const h = dx || 0, v = h ? 0 : dy; const side = h > 0 ? (out ? 'l' : 'r') : h < 0 ? (out ? 'r' : 'l') : v > 0 ? (out ? 't' : 'b') : (out ? 'b' : 't');
    hide = { clipPath: { r: 'inset(0 100% 0 0)', l: 'inset(0 0 0 100%)', b: 'inset(0 0 100% 0)', t: 'inset(100% 0 0 0)' }[side] }; }
  else if (fx === 'pop') { const f = [{ opacity: 0, scale: '0' }, { opacity: op, scale: '1.12', offset: .7 }, { opacity: op, scale: '1' }]; return out ? f.reverse().map((k, i, a) => ({ ...k, offset: k.offset != null ? 1 - k.offset : i / (a.length - 1) })) : f; }
  else hide = { opacity: 0 };
  const pick = o => Object.fromEntries(Object.keys(hide).map(k => [k, o[k]]));
  return out ? [pick(show), hide] : [hide, pick(show)];
}
function playFx(node, ev, mode, extraMs = 0) {
  if (!node || !node.animate) return null;
  const dur = Math.max(.05, +ev.dur || .5) * 1000, delay = Math.max(0, +ev.delay || 0) * 1000 + extraMs;
  try { return node.animate(fxFrames(ev, mode === 'out', node), { duration: dur, delay, easing: EZCSS[ev.ease] || EZCSS.out, fill: mode === 'out' ? 'forwards' : 'backwards' }); } catch { return null; }
}
// copies of layers as they look now, so an Out can play after the page redraws
function makeGhosts(stage, plan) {
  const g = {}; if (!stage) return g;
  for (const { id, ev } of plan) { if (g[id] || evPlay(ev) === 'in' || ev.on === 'start') continue;
    const n = stage.querySelector(`[data-id="${id}"]`); if (!n) continue;
    let x = 0, y = 0, c = n; while (c && c !== stage) { x += c.offsetLeft; y += c.offsetTop; c = c.offsetParent; }
    const k = n.cloneNode(true); k.style.left = x + 'px'; k.style.top = y + 'px'; k.style.pointerEvents = 'none'; k.dataset.ghost = '1'; k.removeAttribute('data-id'); g[id] = k; }
  return g;
}
// play a plan on the stage after it was drawn; returns how long it takes (s)
function runPlan(stage, plan, ghosts = {}, wait = 0) {   // wait: ms before every event starts (a host that times the scene's animation against its transition)
  let longest = 0; if (!stage) return 0;
  for (const { id, ev } of plan) {
    const mode = evPlay(ev), node = stage.querySelector(`[data-id="${id}"]`), ghost = ghosts[id];
    if (ghost && !ghost.isConnected) stage.appendChild(ghost);
    const outNode = ghost || node;
    if (mode === 'in') playFx(node, ev, 'in', wait);
    else if (mode === 'out') { const a = playFx(outNode, ev, 'out', wait); if (ghost && a) a.onfinish = () => ghost.remove(); if (ghost && node) node.animate([{ opacity: 0 }, { opacity: 0 }], { duration: evLen(ev) * 1000, fill: 'none' }); }
    else if (ghost) { const a = playFx(ghost, ev, 'out'); if (a) a.onfinish = () => ghost.remove(); if (node) playFx(node, ev, 'in', Math.max(.05, +ev.dur || .5) * 1000); }
    else if (node) { const a = playFx(node, ev, 'out', wait); if (a) a.onfinish = () => { a.cancel(); playFx(node, { ...ev, delay: 0 }, 'in'); }; }
    longest = Math.max(longest, evLen(ev));
  }
  return longest;
}
function animCSS(e, t) {
  const [dx, dy] = aval(e, 'pos', t), s = aval(e, 'sc', t), r = (+e.rot || 0) + aval(e, 'ro', t);
  return { tf: `translate(${r2(dx)}px,${r2(dy)}px) rotate(${r2(r)}deg) scale(${r2((e.sx ?? 1) * s)},${r2((e.sy ?? 1) * s)})`, op: aval(e, 'op', t) };
}
function applyAnim(root, p, t, still) {   // still: ids of layers that stay as they end (shared with the scene before or after)
  if (!root || !p) return;
  for (const e of p.els) { if (!hasAnim(e)) continue; const n = root.querySelector(`[data-id="${e.id}"]`); if (!n) continue; const a = animCSS(e, still && still.has(e.id) ? pdur(p) : t); n.style.transform = a.tf; n.style.opacity = Math.round(Math.max(0, (+n.dataset.op || 0) * a.op) * 1000) / 1000; }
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
    const A = R.akey ? findAsset(R.acat, R.akey, R.aprof) : null, U = !A && R.akey ? assetUrl(R.akey) : ''; const m = A && A.video && e.media === 'video' ? `<video src="${esc(A.video)}" autoplay muted playsinline loop style="object-fit:${fit}"></video>` : A && A.src ? `<img src="${esc(A.src)}" alt="" style="object-fit:${fit}">` : U ? `<img src="${esc(U)}" alt="" style="object-fit:${fit}">` : media(e, fit);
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

// ---------- layers two scenes share ----------
// a top layer that looks the same in both scenes (same place, size, look and data, layers inside included) stays still
// in a scene transition instead of going out and coming back; returns the ids in scene a (top layers and the layers inside them)
const SIG_SKIP = new Set(['id', 'parent', 'events', 'kf', 'lock', 'name']);
function layerSig(p, e) { const kids = p.els.filter(k => k.parent === e.id);
  return JSON.stringify(Object.keys(e).filter(k => !SIG_SKIP.has(k)).sort().map(k => [k, e[k]])) + '[' + kids.map(k => layerSig(p, k)).join(',') + ']'; }
function sharedLayers(a, b) {
  const out = new Set(); if (!a || !b || a === b) return out;
  const top = p => { const ids = new Set(p.els.map(e => e.id)); return p.els.filter(e => !e.parent || !ids.has(e.parent)); };
  const theirs = new Set(top(b).map(e => layerSig(b, e)));
  const add = id => { out.add(id); a.els.forEach(k => { if (k.parent === id) add(k.id); }); };
  top(a).forEach(e => { if (theirs.has(layerSig(a, e))) add(e.id); });
  return out;
}

// ---------- player: everything a host page needs to show the graphics ----------
const AUTO_OUT = 1;   // s: longest automatic exit (a scene's intro played backwards)
function createPlayer(host, opts = {}) {
  injectCSS(host.ownerDocument);
  const stage = host.ownerDocument.createElement('div');
  stage.style.cssText = 'position:absolute;left:0;top:0;transform-origin:0 0;overflow:hidden';
  host.appendChild(stage);
  let layout = null, cur = null, t = 0, raf = 0, visible = true, hideT = 0, still = null, held = null, holdT = 0, busyUntil = 0, laterT = 0;
  // while the scene comes in or goes out, new data waits: a redraw would drop the running animation and show the last frame at once
  const busy = () => !!held || performance.now() < busyUntil;
  const drawLater = () => { clearTimeout(laterT); laterT = setTimeout(() => { if (busy()) drawLater(); else draw(); }, busyUntil === Infinity ? 250 : Math.max(16, busyUntil - performance.now() + 16)); };
  // data updates: compare each layer's value before and after, then play the events that fire
  const withEvents = fn => { if (busy()) { fn(); drawLater(); return; } const before = cur && visible ? eventVals(cur) : null; fn(); if (!before) { draw(); return; }
    const plan = eventPlan(cur, before, eventVals(cur)), ghosts = plan.length ? makeGhosts(stage, plan) : {}; draw(); if (plan.length) runPlan(stage, plan, ghosts); };
  const fit = () => { if (!layout) return; const W = layout.width || 1920, H = layout.height || 1080, w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight, s = opts.scale ?? Math.min(w / W, h / H); stage.style.width = W + 'px'; stage.style.height = H + 'px'; stage.style.transform = `scale(${s})`; stage.style.left = Math.max(0, (w - W * s) / 2) + 'px'; stage.style.top = Math.max(0, (h - H * s) / 2) + 'px'; };
  let lastH = '';
  // same picture as last time: keep the nodes, so running transitions are not cut off
  const draw = (force) => { if (!cur) { stage.innerHTML = ''; lastH = ''; return; } const h = pageHTML(cur, true); if (force || h !== lastH) { stage.querySelectorAll('[data-ghost]').forEach(g => { if (!force) g.dataset.keep = '1'; }); const keep = force ? [] : [...stage.querySelectorAll('[data-ghost]')]; stage.innerHTML = h; keep.forEach(g => stage.appendChild(g)); lastH = h; } applyAnim(stage, cur, t, still); stage.style.visibility = visible ? 'visible' : 'hidden'; };
  const findPage = ref => layout && (layout.pages.find(p => p.id === ref) || layout.pages.find(p => p.name === ref)) || null;
  const api = {
    setLayout(o) { if (!o || !Array.isArray(o.pages)) throw new Error('Layout needs pages.'); layout = o; setAssets(o.heroes, o.items); if (cur) cur = findPage(cur.id) || null; fit(); draw(); return api; },
    setSnapshot(j) { withEvents(() => setData(fromSnapshot(j))); return api; },
    setData(flat) { withEvents(() => setData(flat)); return api; },
    pages() { return layout ? layout.pages.map(p => ({ id: p.id, name: p.name })) : []; },
    // delay: ms before the scene's own animation starts (its layers wait in their first frame); inMs = how long that animation plays
    // keep: the scene before it (on another player): layers both share stay still; hold: wait in the first frame until play()
    show(ref, { animate = true, delay = 0, keep = null, hold = false } = {}) { delay = Math.max(0, +delay || 0); cancelAnimationFrame(raf); clearTimeout(hideT); clearTimeout(holdT); held = null; busyUntil = 0; const prev = cur, next = findPage(ref);
      // the scene that leaves plays its "when scene ends" events on copies of its layers
      const endPlan = animate && prev && visible && prev !== next ? eventPlan(prev, null, null, ['end']).map(x => ({ id: x.id, ev: { ...x.ev, play: 'out' } })) : [];
      const endGhosts = endPlan.length ? makeGhosts(stage, endPlan) : {};
      cur = next; visible = true; still = null; if (!cur) { draw(); return false; }
      if (animate && keep != null) { const s = sharedLayers(cur, findPage(keep)); still = s.size ? s : null; }
      const d = pdur(cur); t = animate && anyAnim(cur) ? 0 : d; draw(true);
      if (endPlan.length) endPlan.forEach(({ id, ev }) => { const gh = endGhosts[id]; if (!gh) return; stage.appendChild(gh); const a = playFx(gh, ev, 'out'); if (a) a.onfinish = () => gh.remove(); else gh.remove(); });
      const inLen = animate ? runPlan(stage, eventPlan(cur, null, null, ['start']).filter(x => !still || !still.has(x.id)), {}, delay) : 0;
      const kfIn = t < d && (!still || cur.els.some(e => hasAnim(e) && !still.has(e.id)));
      api.inMs = Math.round(Math.max(inLen, kfIn ? d : 0) * 1000);
      const go = () => { held = null; clearTimeout(holdT); busyUntil = performance.now() + delay + api.inMs; stage.getAnimations({ subtree: true }).forEach(a => a.play());
        if (t < d) { const start = performance.now() + delay; const tick = now => { t = Math.min(d, Math.max(0, now - start) / 1000); applyAnim(stage, cur, t, still); if (t < d) raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); } };
      if (hold && api.inMs) { stage.getAnimations({ subtree: true }).forEach(a => a.pause()); held = go; holdT = setTimeout(go, 1500); }   // never stuck if play() does not come
      else go();
      return true; },
    // a scene shown with hold starts its animation now
    play() { if (held) held(); return api; },
    // the scene leaves with its "when scene ends" events; a scene without any leaves the way it came in:
    // its intro keyframes played backwards (at most AUTO_OUT s) and its "when scene starts" events played out
    // keep: the scene coming in after it (on another player): layers both share stay still
    hide({ animate = true, stay = false, keep = null } = {}) { cancelAnimationFrame(raf); clearTimeout(hideT); if (held) held();
      const on = animate && cur && visible, plan = on ? eventPlan(cur, null, null, ['end']) : [], outs = x => ({ id: x.id, ev: { ...x.ev, play: 'out' } });
      still = null; if (on && keep != null) { const s = sharedLayers(cur, findPage(keep)); still = s.size ? s : null; if (still) applyAnim(stage, cur, t, still); }
      const moving = x => !still || !still.has(x.id);
      let len = 0;
      if (plan.length) len = runPlan(stage, plan.filter(moving).map(outs));
      else if (on) {
        len = runPlan(stage, eventPlan(cur, null, null, ['start']).filter(moving).map(outs));
        const back = anyAnim(cur) && (!still || cur.els.some(e => hasAnim(e) && !still.has(e.id))) ? Math.min(t, AUTO_OUT) : 0;
        if (back > 0) { const t0 = t, start = performance.now(), page = cur;
          const tick = now => { if (cur !== page) return; t = Math.max(0, t0 - (now - start) / 1000 * (t0 / back)); applyAnim(stage, cur, t, still); if (t > 0) raf = requestAnimationFrame(tick); };
          raf = requestAnimationFrame(tick); len = Math.max(len, back); }
      }
      api.outMs = Math.round(len * 1000);   // how long the scene takes to leave
      api.kept = still ? still.size : 0;   // layers it shares with the scene after it (keep): they stay on screen
      busyUntil = stay && on ? Infinity : performance.now() + api.outMs;   // stay: the host takes this layer away; never redraw the scene back in
      if (stay) return api;   // the host takes the layer away (scene transitions mix the old scene out)
      if (!len) { visible = false; stage.style.visibility = 'hidden'; return api; }
      hideT = setTimeout(() => { visible = false; stage.style.visibility = 'hidden'; }, len * 1000); return api; },
    fit, element: stage, outMs: 0, kept: 0,
  };
  if (!opts.noResize) addEventListener('resize', fit);
  return api;
}

export const OverlayRenderer = { VERSION, esc, rgba, nk, SLOTS, setData, getData: () => D, flatten, fromSnapshot, withDisplayNames, setAssets, findAsset, hasAssets, assetProfiles, assetUrl, NB, keyOf, evalB, fillMax, resolve, FPS, rt, AP, APD, EZ, EZN, kval, kfs, hasAnim, anyAnim, aval, pdur, animCSS, applyAnim, sharedLayers, EV_ON, EV_PLAY, EV_FX, EV_DEF_PLAY, FX_DIRS, newEvent, evPlay, evLen, evValue, eventVals, eventPlan, fxFrames, playFx, makeGhosts, runPlan, chMap, media, elHTML, pageHTML, CSS, injectCSS, createPlayer };
