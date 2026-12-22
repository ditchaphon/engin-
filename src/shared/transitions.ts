// Scene transitions, shared by the Match Controller monitors (src/tm) and the clean output / OBS page (src/output),
// so what the operator sees on the Output monitor is what goes on air. Settings follow OBS's transitions.

/** what a 'take' carries (output.html message fields; all but kind are optional) */
export type TxOpts = {
  kind: string;         // cut · fade · fadeblack (Fade to colour) · slide · swipe · wipe · stinger
  ms?: number;          // length (not Cut / Stinger)
  dir?: string;         // slide / swipe: the way the scene moves (left, right, up, down)
  cut?: number;         // stinger: ms into the video where the scene switches
  color?: string;       // fade to colour: the colour in between (#rrggbb)
  point?: number;       // fade to colour: switch point, % of the length (10–90)
  swipeIn?: boolean;    // swipe: true = the new scene moves in over the old one; false = the old one moves away
  shape?: string;       // wipe: left, right, up, down (edge moves that way), circle (opens from the centre), iris (closes in)
  soft?: number;        // wipe: softness of the edge, 0–100
  outFirst?: boolean;   // the old scene plays its "when scene ends" events to the end, then the transition starts
};

export const TX_KINDS: [string, string, string][] = [
  ['cut', 'Cut', 'Switch instantly'],
  ['fade', 'Fade', 'Cross-fade: the new scene fades in over the old one'],
  ['fadeblack', 'Fade to colour', 'The old scene fades to a colour, then the new scene fades up'],
  ['slide', 'Slide', 'The new scene pushes the old one out'],
  ['swipe', 'Swipe', 'The new scene moves in over the old one, or the old one moves away'],
  ['wipe', 'Wipe', 'An edge moves across and reveals the new scene'],
  ['stinger', 'Stinger', 'Play the stinger video and switch under it'],
];
export const TX_DIRS: [string, string][] = [['left', '←'], ['up', '↑'], ['down', '↓'], ['right', '→']];
export const TX_SHAPES: [string, string, string][] = [
  ['right', '→', 'Edge moves to the right'], ['left', '←', 'Edge moves to the left'], ['down', '↓', 'Edge moves down'], ['up', '↑', 'Edge moves up'],
  ['circle', '◯', 'Circle opens from the centre'], ['iris', '◎', 'Circle closes in from the edges'],
];
export const TX_DEFAULTS = { color: '#000000', point: 50, swipeIn: true, shape: 'right', soft: 20, outFirst: false };
/** full settings for a scene override (only kind is needed) */
export const txFill = (o: Partial<TxOpts>): TxOpts => ({ kind: 'fade', ms: 400, dir: 'left', cut: 600, ...TX_DEFAULTS, ...o });

/** Out first: tells the old scene's player to hide and waits until its "when scene ends" events have played (at most 5 s) */
export function playOut(win: Window | null | undefined, post: () => void, alive: () => boolean = () => true): Promise<void> {
  return new Promise(res => {
    if (!win) { post(); return res(); }
    let t = 0;
    const on = (e: MessageEvent) => { const d = e.data; if (e.source !== win || !d || d.type !== 'overlay-player' || d.event !== 'out') return;
      removeEventListener('message', on); clearTimeout(t); const ms = Math.min(5000, Math.max(0, Number(d.ms) || 0)); setTimeout(() => res(), alive() ? ms : 0); };
    addEventListener('message', on); t = window.setTimeout(() => { removeEventListener('message', on); res(); }, 600);   // an old player that does not answer
    post();
  });
}
export const txHasLength = (k: string) => ['fade', 'fadeblack', 'slide', 'swipe', 'wipe'].includes(k);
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
  const tidy = () => { if (alive()) { unstyle(newL); unstyle(oldL); } };
  const end = (t: number) => setTimeout(() => { tidy(); done(); }, t);
  const at = (t: number, f: () => void) => setTimeout(() => { if (alive()) f(); }, t);
  const k = o.kind;

  if (k === 'fade') { newL.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: smooth, fill: 'forwards' }); end(ms + 20); return; }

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
    if (o.swipeIn !== false || !oldL) newL.animate([{ transform: `translate(${-x * 100}%,${-y * 100}%)` }, { transform: 'translate(0,0)' }], { duration: ms, easing: glide });
    else { oldL.style.zIndex = '2'; newL.style.zIndex = '1';   // swipe out: the old scene moves away and uncovers the new one
      oldL.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${x * 100}%,${y * 100}%)` }], { duration: ms, easing: glide, fill: 'forwards' }); }
    end(ms + 20); return; }

  if (k === 'wipe') {
    const shape = o.shape || TX_DEFAULTS.shape, f = clamp(o.soft, 0, 100, TX_DEFAULTS.soft) / 200;   // edge up to half the screen wide
    const opt: KeyframeAnimationOptions = { duration: ms, easing: smooth, fill: 'forwards' };
    if (shape === 'circle' || shape === 'iris') {
      const img = `radial-gradient(closest-side, #000 ${(1 - Math.max(f, .005)) * 100}%, transparent 100%)`;
      if (shape === 'circle' || !oldL) { setMask(newL, img, '0% 0%', '50% 50%'); show(); newL.animate(maskFrames('Size', '0% 0%', '300% 300%'), opt); }
      else { show(); oldL.style.zIndex = '2'; newL.style.zIndex = '1'; setMask(oldL, img, '300% 300%', '50% 50%'); oldL.animate(maskFrames('Size', '300% 300%', '0% 0%'), opt); }
    } else {
      const big = (2 + f) * 100, a = 100 / (2 + f), b = (1 + f) * 100 / (2 + f), side = { right: 'to right', left: 'to left', down: 'to bottom', up: 'to top' }[shape] || 'to right';
      const img = `linear-gradient(${side}, #000 ${a}%, transparent ${b}%)`, horiz = shape === 'right' || shape === 'left';
      const from = { right: '100% 0%', left: '0% 0%', down: '0% 100%', up: '0% 0%' }[shape] || '100% 0%', to = { right: '0% 0%', left: '100% 0%', down: '0% 0%', up: '0% 100%' }[shape] || '0% 0%';
      setMask(newL, img, horiz ? `${big}% 100%` : `100% ${big}%`, from); show(); newL.animate(maskFrames('Position', from, to), opt);
    }
    end(ms + 20); return; }

  if (k === 'stinger') { const total = 1000, cut = clamp(o.cut, 200, 900, 600);
    const st = document.createElement('div'); st.className = 'stg'; st.innerHTML = '<i></i><i></i><i></i>'; stage.appendChild(st);
    [...st.children].forEach((b, i) => b.animate([{ transform: 'translateX(-130%) skewX(-18deg)' }, { transform: 'translateX(-4%) skewX(-18deg)', offset: cut / total }, { transform: 'translateX(-4%) skewX(-18deg)', offset: Math.min(.95, cut / total + .08) }, { transform: 'translateX(130%) skewX(-18deg)' }], { duration: total, delay: i * 45, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'both' }));
    at(cut + 45, () => { show(); hideOld(); });
    setTimeout(() => { st.remove(); tidy(); done(); }, total + 140); return; }

  show(); done();   // cut, or anything unknown
}
