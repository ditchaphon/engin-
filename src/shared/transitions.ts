// Scene transitions, shared by the Match Controller monitors (src/tm) and the clean output / OBS page (src/output),
// so what the operator sees on the Output monitor is what goes on air. Settings follow OBS's transitions.

/** what a 'take' carries (output.html message fields; all but kind are optional) */
export type TxOpts = {
  kind: string;         // cut · fade · fadeblack (Fade to colour) · slide · swipe · wipe · luma (Luma wipe) · stinger
  ms?: number;          // length (not Cut / Stinger)
  dir?: string;         // slide / swipe: the way the scene moves (left, right, up, down)
  cut?: number;         // stinger: ms into the video where the scene switches
  color?: string;       // fade to colour: the colour in between (#rrggbb)
  point?: number;       // fade to colour: switch point, % of the length (10–90)
  swipeIn?: boolean;    // swipe: true = the new scene moves in over the old one; false = the old one moves away
  shape?: string;       // wipe: left, right, up, down (edge moves that way), circle (opens from the centre), iris (closes in)
  soft?: number;        // wipe / luma wipe: softness of the edge, 0–100
  luma?: string;        // luma wipe: the pattern (LUMA_PATTERNS)
  invert?: boolean;     // luma wipe: play the pattern the other way (bright parts first)
  outFirst?: boolean;   // Out, then In: the old scene leaves completely (its Out and its "when scene ends" events), then the new one comes in
  out?: Partial<TxOpts>; // how the old scene leaves (In / Out mode). Without it a take mixes the two scenes (the older behaviour)
  anim?: string;        // In / Out mode, the scene's own animation (Overlay Studio events and keyframes) against this side's transition:
                        //   In: with (starts with the transition) · after (starts when it ends) · instead (no transition when the scene has its own animation)
                        //   Out: before (the transition starts when it ends) · with · instead
  animMs?: number;      // moves the scene's animation (In) or the transition (Out) later (+) or earlier (−), ms
};
/** Scene animation choices per side: [value, label, tip] */
export const ANIM_IN: [string, string, string][] = [
  ['with', 'With the transition', 'The scene\'s own animation starts when the transition starts'],
  ['after', 'After the transition', 'The scene\'s own animation starts when the transition has finished'],
  ['instead', 'Instead of it', 'A scene with its own animation comes in with that alone; a scene without one uses this transition'],
];
export const ANIM_OUT: [string, string, string][] = [
  ['before', 'Before the transition', 'The scene\'s own exit plays first; the transition starts when it ends'],
  ['with', 'With the transition', 'The scene\'s own exit and the transition start together'],
  ['instead', 'Instead of it', 'A scene with its own exit goes out with that alone; a scene without one uses this transition'],
];

export const TX_KINDS: [string, string, string][] = [
  ['cut', 'Cut', 'Switch instantly'],
  ['fade', 'Fade', 'Cross-fade: the new scene fades in over the old one'],
  ['fadeblack', 'Fade to colour', 'The old scene fades to a colour, then the new scene fades up'],
  ['slide', 'Slide', 'The new scene pushes the old one out'],
  ['swipe', 'Swipe', 'The new scene moves in over the old one, or the old one moves away'],
  ['wipe', 'Wipe', 'An edge moves across and reveals the new scene'],
  ['luma', 'Luma wipe', 'The new scene comes in following a pattern: dark parts first, bright parts last'],
  ['stinger', 'Stinger', 'Play the stinger video and switch under it'],
];
export const TX_DIRS: [string, string][] = [['left', '←'], ['up', '↑'], ['down', '↓'], ['right', '→']];
export const TX_SHAPES: [string, string, string][] = [
  ['right', '→', 'Edge moves to the right'], ['left', '←', 'Edge moves to the left'], ['down', '↓', 'Edge moves down'], ['up', '↑', 'Edge moves up'],
  ['circle', '◯', 'Circle opens from the centre'], ['iris', '◎', 'Circle closes in from the edges'],
];
export const TX_DEFAULTS = { color: '#000000', point: 50, swipeIn: true, shape: 'right', soft: 20, luma: 'linear-h', invert: false, outFirst: true, anim: 'after', animMs: 0 };   // by default a scene comes in with its transition, then its own animation plays, once the scene on air has gone out
/** In / Out mode: a scene comes in or goes out on its own layer (Swipe is the same as Slide there, so it is left out) */
export const SIDE_KINDS: [string, string, string][] = [
  ['cut', 'Cut', 'At once'],
  ['fade', 'Fade', 'Fades in / fades out'],
  ['fadeblack', 'Fade to colour', 'Out: the screen fades to a colour. In: the colour fades away'],
  ['slide', 'Slide', 'Moves in from a side / moves out to a side'],
  ['wipe', 'Wipe', 'An edge moves across and shows / hides the scene'],
  ['luma', 'Luma wipe', 'Shows / hides the scene following a pattern: dark parts first'],
  ['stinger', 'Stinger', 'Plays the stinger video; the scene appears / goes at the cut point'],
];
export const OUT_DEFAULT: Partial<TxOpts> = { kind: 'fade', ms: 400, dir: 'left', cut: 600, color: '#000000', shape: 'right', soft: 20, luma: 'linear-h', invert: false, anim: 'with', animMs: 0 };
export const sideFill = (o?: Partial<TxOpts>): TxOpts => ({ ...OUT_DEFAULT, ...(o || {}) } as TxOpts);
/** full settings for a scene override (only kind is needed) */
export const txFill = (o: Partial<TxOpts>): TxOpts => ({ kind: 'fade', ms: 400, dir: 'left', cut: 600, ...TX_DEFAULTS, ...o, out: sideFill(o.out) });

/** tells the old scene's player to hide; resolves with how long its exit plays (ms, at most 5 s; 0 if the player does not answer) */
export function outLen(win: Window | null | undefined, post: () => void): Promise<number> { return outInfo(win, post).then(r => r.ms); }
/** like outLen, with how many layers the old scene shares with the next one (hide with keep); those must stay on screen */
export function outInfo(win: Window | null | undefined, post: () => void): Promise<{ ms: number; shared: number }> {
  return new Promise(res => {
    if (!win) { post(); return res({ ms: 0, shared: 0 }); }
    let t = 0;
    const on = (e: MessageEvent) => { const d = e.data; if (e.source !== win || !d || d.type !== 'overlay-player' || d.event !== 'out') return;
      removeEventListener('message', on); clearTimeout(t); res({ ms: Math.min(5000, Math.max(0, Number(d.ms) || 0)), shared: Math.max(0, Number(d.shared) || 0) }); };
    addEventListener('message', on); t = window.setTimeout(() => { removeEventListener('message', on); res({ ms: 0, shared: 0 }); }, 600);   // an old player that does not answer
    post();
  });
}
/** tells the new scene's player to show; resolves with how long its own animation plays (ms, at most 10 s; 0 if none or no answer) */
export function inLen(win: Window | null | undefined, post: () => void): Promise<number> {
  return new Promise(res => {
    if (!win) { post(); return res(0); }
    let t = 0;
    const on = (e: MessageEvent) => { const d = e.data; if (e.source !== win || !d || d.type !== 'overlay-player' || (d.event !== 'shown' && d.event !== 'error')) return;
      removeEventListener('message', on); clearTimeout(t); res(Math.min(10000, Math.max(0, Number(d.ms) || 0))); };
    addEventListener('message', on); t = window.setTimeout(() => { removeEventListener('message', on); res(0); }, 600);
    post();
  });
}
/** Out first: hides the old scene and waits until its exit has played */
export async function playOut(win: Window | null | undefined, post: () => void, alive: () => boolean = () => true): Promise<void> {
  const ms = await outLen(win, post); if (alive() && ms) await new Promise(r => setTimeout(r, ms));
}
export const txHasLength = (k: string) => ['fade', 'fadeblack', 'slide', 'swipe', 'wipe', 'luma'].includes(k);

// ---------- Luma wipe (OBS "Luma Wipe"): a grey pattern decides where the new scene appears first.
// The patterns are drawn here from formulas (same names as OBS's list), not copied from OBS's pictures.
export const LUMA_PATTERNS: [string, string][] = [
  ['barndoor-botleft', 'Barndoor bottom left'], ['barndoor-h', 'Barndoor horizontal'], ['barndoor-topleft', 'Barndoor top left'], ['barndoor-v', 'Barndoor vertical'],
  ['blinds-h', 'Blinds horizontal'], ['box-botleft', 'Box bottom left'], ['box-botright', 'Box bottom right'], ['box-topleft', 'Box top left'], ['box-topright', 'Box top right'],
  ['burst', 'Burst'], ['checkerboard-small', 'Checkerboard small'], ['circles', 'Circles'], ['clock', 'Clock'], ['cloud', 'Cloud'], ['curtain', 'Curtain'], ['fan', 'Fan'],
  ['fractal', 'Fractal'], ['iris', 'Iris'], ['linear-h', 'Linear horizontal'], ['linear-topleft', 'Linear top left'], ['linear-topright', 'Linear top right'], ['linear-v', 'Linear vertical'],
  ['parallel-zigzag-h', 'Parallel zigzag horizontal'], ['parallel-zigzag-v', 'Parallel zigzag vertical'], ['sinus9', 'Sinus 9'], ['spiral', 'Spiral'], ['square', 'Square'], ['squares', 'Squares'],
  ['stripes', 'Stripes'], ['strips-h', 'Strips horizontal'], ['strips-v', 'Strips vertical'], ['watercolor', 'Watercolor'], ['zigzag-h', 'Zigzag horizontal'], ['zigzag-v', 'Zigzag vertical'],
];
const LW = 256, LH = 144;   // the pattern is worked out at this size and stretched over the screen
const fract = (v: number) => v - Math.floor(v), tri = (v: number) => Math.abs(fract(v) * 2 - 1), cl01 = (v: number) => v < 0 ? 0 : v > 1 ? 1 : v;
const hash = (x: number, y: number) => fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);
const vnoise = (x: number, y: number) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1); return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy; };
const fbm = (x: number, y: number, n = 5) => { let v = 0, a = .5, f = 1, t = 0; for (let i = 0; i < n; i++) { v += a * vnoise(x * f, y * f); t += a; a /= 2; f *= 2; } return v / t; };
const steps = (n: number, k: number) => Math.min(n - 1, Math.floor(k * n));
/** 0 = comes in first, 1 = last; u, v go 0–1 across and down the screen, x, y are centred and keep circles round */
const LUMA_FN: Record<string, (u: number, v: number, x: number, y: number) => number> = {
  'linear-h': u => u, 'linear-v': (_u, v) => v, 'linear-topleft': (u, v) => (u + v) / 2, 'linear-topright': (u, v) => (1 - u + v) / 2,
  'barndoor-h': u => Math.abs(2 * u - 1), 'barndoor-v': (_u, v) => Math.abs(2 * v - 1),
  'barndoor-topleft': (u, v) => 1 - Math.abs(u - v), 'barndoor-botleft': (u, v) => 1 - Math.abs(u + v - 1),
  'box-topleft': (u, v) => Math.max(u, v), 'box-topright': (u, v) => Math.max(1 - u, v), 'box-botleft': (u, v) => Math.max(u, 1 - v), 'box-botright': (u, v) => Math.max(1 - u, 1 - v),
  'blinds-h': (_u, v) => fract(v * 12),
  'strips-h': (u, v) => (steps(12, v) + u) / 12, 'strips-v': u => (steps(12, u) + .5) / 12 * .92 + .08 * u,
  'stripes': (u, v) => steps(10, v) % 2 ? 1 - u : u,
  'zigzag-h': (u, v) => cl01((steps(10, cl01(v + .035 * (tri(u * 16) - .5))) + u) / 10), 'zigzag-v': (u, v) => cl01((steps(10, cl01(u + .035 * (tri(v * 9) - .5))) + v) / 10),
  'parallel-zigzag-h': (u, v) => { const b = steps(12, cl01(v + .03 * (tri(u * 16) - .5))); return ((b % 2 ? 11 - b : b) + u) / 12; },
  'parallel-zigzag-v': (u, v) => { const b = steps(12, cl01(u + .03 * (tri(v * 9) - .5))); return ((b % 2 ? 11 - b : b) + v) / 12; },
  'checkerboard-small': (u, v) => hash(Math.floor(u * 32), Math.floor(v * 18)) * .9 + .1 * u,
  'iris': (_u, _v, x, y) => cl01(Math.hypot(x, y) / Math.hypot(.5 * 16 / 9, .5)),
  'circles': (_u, _v, x, y) => tri(Math.hypot(x, y) * 2.2),
  'square': (u, v) => Math.max(Math.abs(2 * u - 1), Math.abs(2 * v - 1)),
  'squares': (u, v) => tri(Math.max(Math.abs(2 * u - 1), Math.abs(2 * v - 1)) * 3),
  'clock': (_u, _v, x, y) => fract(Math.atan2(x, -y) / (2 * Math.PI)),
  'fan': (_u, _v, x, y) => Math.abs(Math.atan2(x, -y)) / Math.PI,
  'burst': (_u, _v, x, y) => cl01(Math.hypot(x, y) / Math.hypot(.5 * 16 / 9, .5) * (.75 + .25 * Math.cos(Math.atan2(y, x) * 18))),
  'spiral': (_u, _v, x, y) => { const r = Math.hypot(x, y) / Math.hypot(.5 * 16 / 9, .5), a = fract(Math.atan2(y, x) / (2 * Math.PI)); return cl01((Math.floor(r * 3 - a) + a) / 3); },
  'sinus9': (u, v) => cl01(.5 + .25 * (Math.sin(u * 9 + Math.sin(v * 3)) + Math.sin(v * 7 + u * 3))),
  'cloud': (u, v) => fbm(u * 6, v * 4),
  'watercolor': (u, v) => fbm(u * 3 + 1.5 * fbm(u * 2, v * 2, 3), v * 2 + 1.5 * fbm(u * 2 + 5, v * 2, 3), 4),
  'fractal': (_u, _v, x, y) => { const r = Math.hypot(x, y), a = Math.atan2(y, x); return cl01(.55 * cl01(r / .9) + .45 * tri(a * 2 / Math.PI + Math.log(r + .02) * 1.4)); },
  'curtain': (u, v) => cl01((1 - v) * .8 + .25 * (fbm(u * 10, 1.3, 3) - .4)),
};
const lumaCache: Record<string, Float32Array> = {};
/** the pattern as LW × LH values, 0–1 */
export function lumaMap(name: string): Float32Array {
  const key = LUMA_FN[name] ? name : TX_DEFAULTS.luma;
  if (lumaCache[key]) return lumaCache[key];
  const fn = LUMA_FN[key], m = new Float32Array(LW * LH);
  for (let j = 0; j < LH; j++) for (let i = 0; i < LW; i++) { const u = (i + .5) / LW, v = (j + .5) / LH; m[j * LW + i] = cl01(fn(u, v, (u - .5) * 16 / 9, v - .5)); }
  return (lumaCache[key] = m);
}
/** draws a pattern into a canvas (the small preview in the Transition settings) */
export function drawLuma(cv: HTMLCanvasElement, name: string, invert = false) {
  const m = lumaMap(name), g = cv.getContext('2d'); if (!g) return;
  cv.width = LW; cv.height = LH; const img = g.createImageData(LW, LH);
  for (let k = 0; k < m.length; k++) { const c = Math.round((invert ? 1 - m[k] : m[k]) * 255); img.data[k * 4] = img.data[k * 4 + 1] = img.data[k * 4 + 2] = c; img.data[k * 4 + 3] = 255; }
  g.putImageData(img, 0, 0);
}
export const TX_V: Record<string, [number, number]> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1], 'up-left': [-1, -1], 'up-right': [1, -1], 'down-left': [-1, 1], 'down-right': [1, 1] };

type Parts = {
  stage: HTMLElement;          // the screen the layers sit in (the stinger is drawn on it)
  oldL: HTMLElement | null;    // scene leaving (under newL)
  newL: HTMLElement;           // scene coming in, opacity 0 until shown
  blk: HTMLElement | null;     // full-screen colour layer above both
  alive?: () => boolean;       // false once another take has replaced this one
  done: () => void;            // called once at the end (the caller drops oldL)
};

const clamp = (v: unknown, lo: number, hi: number, d: number) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
const MASK = ['maskImage', 'maskSize', 'maskPosition', 'maskRepeat', 'webkitMaskImage', 'webkitMaskSize', 'webkitMaskPosition', 'webkitMaskRepeat', 'zIndex'] as const;
const unstyle = (el: HTMLElement | null) => { if (el) MASK.forEach(k => { (el.style as unknown as Record<string, string>)[k] = ''; }); };
const setMask = (el: HTMLElement, img: string, size: string, pos: string) => {
  const st = el.style as unknown as Record<string, string>;
  st.maskImage = st.webkitMaskImage = img; st.maskSize = st.webkitMaskSize = size; st.maskPosition = st.webkitMaskPosition = pos; st.maskRepeat = st.webkitMaskRepeat = 'no-repeat';
};
const maskFrames = (prop: 'Position' | 'Size', a: string, b: string): Keyframe[] => [{ ['mask' + prop]: a, ['webkitMask' + prop]: a }, { ['mask' + prop]: b, ['webkitMask' + prop]: b }];

/** plays one transition; the new layer must already have loaded */
export function playTx(o: TxOpts, p: Parts) {
  const { stage, oldL, newL, blk, done } = p, alive = p.alive || (() => true);
  const ms = Math.max(120, Number(o.ms) || 400), smooth = 'cubic-bezier(.4,0,.2,1)', glide = 'cubic-bezier(.77,0,.18,1)';
  const show = () => { newL.style.opacity = '1'; };
  const hideOld = () => { if (oldL) oldL.style.visibility = 'hidden'; };
  // a take that cuts in before this one ends may reuse these layers: start clean, and only tidy up while still the current take
  unstyle(newL); unstyle(oldL); if (oldL) oldL.getAnimations().forEach(a => a.cancel());
  const tidy = () => { if (alive()) { unstyle(newL); if (oldL) { oldL.style.visibility = 'hidden'; unstyle(oldL); } } };   // the transition has taken the old scene out
  const end = (t: number) => setTimeout(() => { tidy(); done(); }, t);
  const at = (t: number, f: () => void) => setTimeout(() => { if (alive()) f(); }, t);
  const k = o.kind;
  // overlays are see-through, so the old scene has to leave too (as in OBS, where the transition mixes both scenes)
  const fadeOld = (dur = ms, delay = 0) => { if (oldL) oldL.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur, delay, easing: smooth, fill: 'forwards' }); };

  if (k === 'fade') { newL.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: smooth, fill: 'forwards' }); fadeOld(); end(ms + 20); return; }

  if (k === 'fadeblack' && blk) {   // OBS "Fade to Color": colour + switch point
    const a = ms * clamp(o.point, 10, 90, TX_DEFAULTS.point) / 100, b = ms - a;
    blk.style.background = /^#[0-9a-f]{6}$/i.test(o.color || '') ? o.color! : TX_DEFAULTS.color;
    blk.animate([{ opacity: 0 }, { opacity: 1 }], { duration: a, easing: 'ease-in', fill: 'forwards' });
    at(a, () => { show(); hideOld(); blk.animate([{ opacity: 1 }, { opacity: 0 }], { duration: b, easing: 'ease-out', fill: 'forwards' }); });
    end(ms + 20); return; }

  if (k === 'slide') { const [x, y] = TX_V[o.dir || ''] || TX_V.left; show();
    newL.animate([{ transform: `translate(${-x * 100}%,${-y * 100}%)` }, { transform: 'translate(0,0)' }], { duration: ms, easing: glide });
    if (oldL) oldL.animate([{ transform: 'translate(0,0)', filter: 'brightness(1)' }, { transform: `translate(${x * 35}%,${y * 35}%)`, filter: 'brightness(.35)' }], { duration: ms, easing: glide, fill: 'forwards' });
    end(ms + 20); return; }

  if (k === 'swipe') { const [x, y] = TX_V[o.dir || ''] || TX_V.left; show();
    if (o.swipeIn !== false || !oldL) { newL.animate([{ transform: `translate(${-x * 100}%,${-y * 100}%)` }, { transform: 'translate(0,0)' }], { duration: ms, easing: glide }); fadeOld(); }
    else { oldL.style.zIndex = '2'; newL.style.zIndex = '1';   // swipe out: the old scene moves away and uncovers the new one
      oldL.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${x * 100}%,${y * 100}%)` }], { duration: ms, easing: glide, fill: 'forwards' }); }
    end(ms + 20); return; }

  if (k === 'wipe') {
    const shape = o.shape || TX_DEFAULTS.shape, f = clamp(o.soft, 0, 100, TX_DEFAULTS.soft) / 200;   // edge up to half the screen wide
    const opt: KeyframeAnimationOptions = { duration: ms, easing: smooth, fill: 'forwards' };
    if (shape === 'circle' || shape === 'iris') {
      const img = `radial-gradient(closest-side, #000 ${(1 - Math.max(f, .005)) * 100}%, transparent 100%)`;
      if (shape === 'circle' || !oldL) { setMask(newL, img, '0% 0%', '50% 50%'); show(); newL.animate(maskFrames('Size', '0% 0%', '300% 300%'), opt); fadeOld(); }
      else { show(); oldL.style.zIndex = '2'; newL.style.zIndex = '1'; setMask(oldL, img, '300% 300%', '50% 50%'); oldL.animate(maskFrames('Size', '300% 300%', '0% 0%'), opt); newL.animate([{ opacity: 0 }, { opacity: 1 }], opt); }
    } else {
      const big = (2 + f) * 100, a = 100 / (2 + f), b = (1 + f) * 100 / (2 + f), side = { right: 'to right', left: 'to left', down: 'to bottom', up: 'to top' }[shape] || 'to right';
      const img = `linear-gradient(${side}, #000 ${a}%, transparent ${b}%)`, horiz = shape === 'right' || shape === 'left';
      const from = { right: '100% 0%', left: '0% 0%', down: '0% 100%', up: '0% 0%' }[shape] || '100% 0%', to = { right: '0% 0%', left: '100% 0%', down: '0% 0%', up: '0% 100%' }[shape] || '0% 0%';
      setMask(newL, img, horiz ? `${big}% 100%` : `100% ${big}%`, from); show(); newL.animate(maskFrames('Position', from, to), opt);
      if (oldL) { setMask(oldL, `linear-gradient(${side}, transparent ${a}%, #000 ${b}%)`, horiz ? `${big}% 100%` : `100% ${big}%`, from); oldL.animate(maskFrames('Position', from, to), opt); }   // the old scene keeps the other side
    }
    end(ms + 20); return; }

  if (k === 'luma') {   // same maths as OBS's luma wipe shader: at time t a point shows once its grey is below t
    const m = lumaMap(o.luma || ''), inv = !!o.invert, soft = Math.max(.005, clamp(o.soft, 0, 100, TX_DEFAULTS.soft) / 100);
    const cv = document.createElement('canvas'); cv.width = LW; cv.height = LH; const g = cv.getContext('2d'), img = g?.createImageData(LW, LH), oimg = g?.createImageData(LW, LH);
    if (!g || !img || !oimg) { show(); hideOld(); end(0); return; }
    const frame = (p: number) => { const t = p * (1 + soft), d = img.data, od = oimg.data;
      for (let i = 0; i < m.length; i++) { const l = inv ? 1 - m[i] : m[i], a = l <= t - soft ? 255 : l >= t ? 0 : Math.round((t - l) / soft * 255); d[i * 4 + 3] = a; od[i * 4 + 3] = 255 - a; }
      g.putImageData(img, 0, 0); setMask(newL, `url(${cv.toDataURL()})`, '100% 100%', '0 0');
      if (oldL) { g.putImageData(oimg, 0, 0); setMask(oldL, `url(${cv.toDataURL()})`, '100% 100%', '0 0'); } };   // the old scene shows where the new one does not yet
    frame(0); show();
    const t0 = performance.now();   // timers, not requestAnimationFrame, so a hidden window still finishes the take
    const tick = () => { if (!alive()) return; const p = Math.min(1, (performance.now() - t0) / ms); frame(p); if (p < 1) setTimeout(tick, 16); else end(0); };
    setTimeout(tick, 16); return; }

  if (k === 'stinger') { const total = 1000, cut = clamp(o.cut, 200, 900, 600);
    const st = document.createElement('div'); st.className = 'stg'; st.innerHTML = '<i></i><i></i><i></i>'; stage.appendChild(st);
    [...st.children].forEach((b, i) => b.animate([{ transform: 'translateX(-130%) skewX(-18deg)' }, { transform: 'translateX(-4%) skewX(-18deg)', offset: cut / total }, { transform: 'translateX(-4%) skewX(-18deg)', offset: Math.min(.95, cut / total + .08) }, { transform: 'translateX(130%) skewX(-18deg)' }], { duration: total, delay: i * 45, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'both' }));
    at(cut + 45, () => { show(); hideOld(); });
    setTimeout(() => { st.remove(); tidy(); done(); }, total + 140); return; }

  show(); done();   // cut, or anything unknown
}


// ---------- In / Out mode: one scene comes in or goes out on its own layer (the other scene is not touched) ----------
type SideParts = { stage: HTMLElement; layer: HTMLElement; blk: HTMLElement | null; alive?: () => boolean };
const WIPE_LUMA: Record<string, [string, boolean]> = { right: ['linear-h', false], left: ['linear-h', true], down: ['linear-v', false], up: ['linear-v', true], circle: ['iris', false], iris: ['iris', true] };
/** how long a side plays, in ms */
export const sideLen = (o: Partial<TxOpts>) => o.kind === 'cut' ? 0 : o.kind === 'stinger' ? 1000 : Math.max(120, Number(o.ms) || 400);
/** plays one scene coming in (side 'in') or going out ('out'); resolves when it has finished. 'in' expects the layer at opacity 0 */
export function playSide(o: Partial<TxOpts>, side: 'in' | 'out', p: SideParts): Promise<void> {
  const { stage, layer, blk } = p, alive = p.alive || (() => true), k = o.kind || 'cut', ms = sideLen(o), inn = side === 'in';
  const smooth = 'cubic-bezier(.4,0,.2,1)', glide = 'cubic-bezier(.77,0,.18,1)';
  const on = () => { layer.style.opacity = '1'; layer.style.visibility = ''; }, off = () => { layer.style.visibility = 'hidden'; };
  unstyle(layer); layer.getAnimations().forEach(a => a.cancel());
  return new Promise(res => {
    const fin = (t: number, f?: () => void) => setTimeout(() => { if (alive()) { unstyle(layer); f?.(); } res(); }, t);
    // a colour left on screen by the last scene's Fade to colour goes away as this scene comes in
    if (inn && blk && k !== 'fadeblack' && Number(getComputedStyle(blk).opacity) > 0) blk.animate([{ opacity: getComputedStyle(blk).opacity }, { opacity: 0 }], { duration: Math.max(200, ms), easing: smooth, fill: 'forwards' });
    if (k === 'fade') { on(); layer.animate(inn ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: smooth, fill: 'forwards' });
      return fin(ms + 20, () => { layer.getAnimations().forEach(a => a.cancel()); if (!inn) off(); }); }
    if (k === 'slide' || k === 'swipe') { const [x, y] = TX_V[o.dir || ''] || TX_V.left; on();
      layer.animate(inn ? [{ transform: `translate(${-x * 100}%,${-y * 100}%)` }, { transform: 'translate(0,0)' }] : [{ transform: 'translate(0,0)' }, { transform: `translate(${x * 100}%,${y * 100}%)` }], { duration: ms, easing: glide, fill: 'forwards' });
      return fin(ms + 20, () => { layer.getAnimations().forEach(a => a.cancel()); if (!inn) off(); }); }
    if (k === 'fadeblack' && blk) {
      blk.style.background = /^#[0-9a-f]{6}$/i.test(o.color || '') ? o.color! : TX_DEFAULTS.color;
      if (inn) { blk.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease-out', fill: 'forwards' }); on(); return fin(ms + 20); }
      blk.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: 'ease-in', fill: 'forwards' }); return fin(ms + 20, off); }   // the colour stays until the next scene comes in
    if (k === 'wipe' || k === 'luma') {
      const [pat, inv0] = k === 'wipe' ? (WIPE_LUMA[o.shape || ''] || WIPE_LUMA.right) : [o.luma || TX_DEFAULTS.luma, false];
      const m = lumaMap(pat), inv = k === 'wipe' ? inv0 : !!o.invert, soft = Math.max(.005, clamp(o.soft, 0, 100, TX_DEFAULTS.soft) / 100);
      const cv = document.createElement('canvas'); cv.width = LW; cv.height = LH; const g = cv.getContext('2d'), img = g?.createImageData(LW, LH);
      if (!g || !img) { if (inn) on(); else off(); return fin(0); }
      const frame = (q: number) => { const t = q * (1 + soft), d = img.data;
        for (let i = 0; i < m.length; i++) { const l = inv ? 1 - m[i] : m[i], a = l <= t - soft ? 255 : l >= t ? 0 : Math.round((t - l) / soft * 255); d[i * 4 + 3] = inn ? a : 255 - a; }
        g.putImageData(img, 0, 0); setMask(layer, `url(${cv.toDataURL()})`, '100% 100%', '0 0'); };
      frame(0); on(); const t0 = performance.now();
      const tick = () => { if (!alive()) return res(); const q = Math.min(1, (performance.now() - t0) / ms); frame(q); if (q < 1) setTimeout(tick, 16); else fin(0, () => { if (!inn) off(); }); };
      setTimeout(tick, 16); return; }
    if (k === 'stinger') { const cut = clamp(o.cut, 200, 900, 600);
      const st = document.createElement('div'); st.className = 'stg'; st.innerHTML = '<i></i><i></i><i></i>'; stage.appendChild(st);
      [...st.children].forEach((b, i) => b.animate([{ transform: 'translateX(-130%) skewX(-18deg)' }, { transform: 'translateX(-4%) skewX(-18deg)', offset: cut / 1000 }, { transform: 'translateX(-4%) skewX(-18deg)', offset: Math.min(.95, cut / 1000 + .08) }, { transform: 'translateX(130%) skewX(-18deg)' }], { duration: 1000, delay: i * 45, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'both' }));
      setTimeout(() => { if (alive()) { if (inn) on(); else off(); } }, cut + 45);
      return setTimeout(() => { st.remove(); res(); }, 1140); }
    if (inn) on(); else off(); res();   // cut
  });
}

/** a take in In / Out mode: the old scene leaves with its Out (and its own exit, which the player times), the new one comes in with its In.
 *  Out, then In (outFirst) waits until the old scene has gone; Together starts both at once. Resolves when both have finished */
export async function playInOut(tx: TxOpts, p: { stage: HTMLElement; oldL: HTMLElement | null; newL: HTMLElement; blk: HTMLElement | null; alive: () => boolean;
  hideOld: () => Promise<number | { ms: number; shared?: number }>; showNew: (delay: number, hold?: boolean) => Promise<number> | void; playNew?: () => void }) {
  const { stage, oldL, newL, blk, alive } = p, wait = (ms: number) => new Promise<void>(r => setTimeout(r, alive() ? Math.max(0, ms) : 0));
  // the two scenes share layers (a Scoreboard in both): a transition moves a whole scene, so this take has none; the shared layers stay
  // still and only the other layers play their own animations (Instead of it on both sides)
  let sharedRes: (n: number) => void = () => {}; const sharedP = new Promise<number>(r => { sharedRes = r; }); if (!oldL) sharedRes(0);
  const hide = async () => { const r = await p.hideOld(), ms = typeof r === 'number' ? r : r.ms, sh = typeof r === 'number' ? 0 : Number(r.shared) || 0; sharedRes(sh); return { ms, sh }; };
  // Out: the old scene's own exit ("when scene ends" events) against its Out transition (Scene animation: before / with / instead, + offset)
  const late: { cut: (() => Promise<void>) | null } = { cut: null };   // Out, then In with both Instead of it: the old layer goes when the new one is on screen
  const leave = async () => { if (!oldL) return;
    const o = sideFill(tx.out), mode = o.anim || 'with', off = Number(o.animMs) || 0, trans = (x: Partial<TxOpts>) => playSide(x, 'out', { stage, layer: oldL, blk, alive });
    if (mode === 'with' && off < 0) {   // − = the transition starts before the exit
      await Promise.all([(async () => { await wait(-off); const { ms } = await hide(); await wait(ms); })(), (async () => { if (alive()) await trans(o); })()]); return; }
    const { ms, sh } = await hide(); if (!alive()) return;
    if (sh || (mode === 'instead' && ms > 0)) {   // Instead of it: + 50 ms, as the player starts its exit a frame or two after it answers
      await wait(ms + 50); if (!alive()) return;
      if (tx.outFirst && (sh || (tx.anim || 'with') === 'instead')) { late.cut = () => trans({ kind: 'cut' }); return; } await trans({ kind: 'cut' }); return; }
    if (mode === 'with') { await Promise.all([wait(ms), (async () => { await wait(off); if (alive()) await trans(o); })()]); return; }   // + = the transition starts later
    if (mode === 'before') await wait(ms + off);
    if (alive()) await trans(o); };
  const leaving = leave();
  if (tx.outFirst) { await leaving; if (!alive()) return; }
  // In: the new scene's own animation against its In transition (with / after / instead, + offset)
  const sh = await sharedP; if (!alive()) return;
  const mode = sh ? 'instead' : tx.anim || 'with', off = Number(tx.animMs) || 0, len = sideLen(tx);
  const comeIn = async () => {
    if (mode === 'instead') { const ms = await Promise.resolve(p.showNew(0, true)) || 0; if (!alive()) return;
      // the new layer is on screen in its first frame, then its animation starts: nothing of it is missed
      if (ms > 0 || sh) { const cut = playSide({ kind: 'cut' }, 'in', { stage, layer: newL, blk, alive }); p.playNew?.(); await cut; } else { p.playNew?.(); await playSide(tx, 'in', { stage, layer: newL, blk, alive }); }
      if (late.cut) { const c = late.cut; late.cut = null; await c(); } return; }
    const start = (mode === 'after' ? len : 0) + off;   // when the scene's animation starts, from the start of the transition
    if (start >= 0) { p.showNew(start); await playSide(tx, 'in', { stage, layer: newL, blk, alive }); return; }
    p.showNew(0); await wait(-start); if (alive()) await playSide(tx, 'in', { stage, layer: newL, blk, alive }); };
  await Promise.all([leaving, comeIn()]);
  if (late.cut && alive()) await late.cut();
}
