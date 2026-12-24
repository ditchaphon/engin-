// Overlay Studio: everything drawn on top of the panels (SYSTEM-DOC section 12): menus, toast, dialogs (keyboard
// shortcuts, canvas size, templates), the colour picker (inline in Properties and as a pop-up), the selection
// overlay on the canvas (boxes, handles, smart guides, ruler guides) and the inline text editor.
// legacy.js sets what to show in `ui` / its own state, then calls redraw('<part>').
import { Fragment, useEffect, useLayoutEffect, useReducer, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { lib, redraw, ui, useGen, type CpOpt, type Dlg } from './store';

/* eslint-disable @typescript-eslint/no-explicit-any */
type El = Record<string, any>;
const svg = (html: string) => ({ dangerouslySetInnerHTML: { __html: html } });
const ic = (k: string, s?: number) => svg(lib.ic(k, s));
const css = (o: Record<string, string | number | undefined>) => o as CSSProperties;
const px = (n: number) => n + 'px';

// ---------- menus ----------
const MENU_BTNS = [['file', 'File'], ['edit', 'Edit'], ['help', 'Help']];
export function MenuBar() {
  useGen('menu');
  const m = ui.menu;
  return <nav className="menu" aria-label="Menu">{MENU_BTNS.map(([k, l]) =>
    <button key={k} className="btn ghost" data-tm={k} aria-haspopup="menu" aria-expanded={m.tmTouched ? String(m.tm === k) as 'true' : undefined}>{l}</button>)}</nav>;
}
export function Menu() {
  const g = useGen('menu'), m = ui.menu;
  const style: CSSProperties = { display: m.open ? 'block' : 'none' };
  if (m.x !== undefined) { style.left = px(m.x); style.top = px(m.y!); }
  return <div className="pop" id="tmenu" style={style} role="menu" data-k={m.k}><Fragment key={g}>{m.items.map((it, i) => it.hr ? <hr key={i} /> :
    <button key={i} role="menuitem" data-cmd={it.c} disabled={it.dis}><span>{it.label}</span><kbd>{it.kbd}</kbd></button>)}</Fragment></div>;
}

// ---------- toast ----------
export function Toast() {
  useGen('toast');
  const t = ui.toast;
  const undo = () => { const a = t.act; if (a) a(); t.on = false; redraw('toast'); };
  return <div className="toast" id="toast" style={{ opacity: t.on ? 1 : 0, pointerEvents: t.pe ? 'auto' : 'none' }}>{t.msg}{t.act && <button id="tAct" onClick={undo}>Undo</button>}</div>;
}

// ---------- dialogs ----------
const QUICK = [['Draw', 'U rectangle · T text · drop files to place'], ['Select', 'Click = group · double-click = go inside · Ctrl+click = one layer'], ['Move', 'Drag · arrows nudge 1 px · Shift+arrows 10 px · Alt+drag copies'], ['Resize', 'Drag handles · Shift keeps proportions · Alt from center'], ['Animate', 'Properties › Animation › pick a preset · Space previews'], ['Preview', 'Tab: see the scene as it will look on air · Esc returns']];
const KEYS: [string, [string, string][]][] = [
  ['Tools', [['V', 'Move'], ['U / M', 'Rectangle'], ['O', 'Ellipse'], ['T', 'Text'], ['Ctrl+Shift+P', 'Place image / video'], ['H / hold Space', 'Hand (pan)'], ['Z', 'Zoom']]],
  ['Select', [['Click', 'Select (group or layer, see Auto-select)'], ['Double-click', 'Go inside a group'], ['Ctrl+click', 'Select one layer'], ['Shift+click', 'Add to selection'], ['Ctrl+A', 'Select all'], ['Ctrl+D', 'Deselect'], ['Ctrl+Shift+I', 'Inverse'], ['Esc', 'Deselect']]],
  ['Move & resize', [['Drag', 'Move'], ['Alt+drag', 'Copy'], ['Arrows', 'Nudge 1 px'], ['Shift+arrows', 'Nudge 10 px'], ['Hold Ctrl while dragging', 'Ignore smart guides'], ['Shift+drag handle', 'Keep proportions'], ['Alt+drag handle', 'Resize from center']]],
  ['Edit', [['Ctrl+Z', 'Undo'], ['Ctrl+Shift+Z / Ctrl+Y', 'Redo'], ['Ctrl+C', 'Copy'], ['Ctrl+X', 'Cut'], ['Ctrl+V', 'Paste (layers, or images from other apps)'], ['Ctrl+J', 'Duplicate'], ['Del', 'Delete']]],
  ['Layer', [['Ctrl+G', 'Group'], ['Ctrl+Shift+G', 'Ungroup'], ['Ctrl+]', 'Bring forward'], ['Ctrl+[', 'Send backward'], ['Ctrl+Shift+]', 'Bring to front'], ['Ctrl+Shift+[', 'Send to back'], ['Ctrl+,', 'Hide / show'], ['Ctrl+/', 'Lock / unlock'], ['F7', 'Layers']]],
  ['View', [['Ctrl + / −', 'Zoom in / out'], ['Ctrl+scroll', 'Zoom at pointer'], ['Ctrl+0', 'Fit on screen'], ['Ctrl+1', 'Actual size'], ['Ctrl+U', 'Smart guides on / off']]],
  ['Preview & file', [['Tab / F1', 'Preview on / off'], ['Space (tap)', 'Play animation'], ['Ctrl+S', 'Save'], ['Ctrl+O', 'Open'], ['Ctrl+E', 'Export'], ['Drop files', 'Place on the canvas']]]];

/** Backdrop + Esc + [data-x] close, like every Studio dialog. */
function Modal({ className = 'modal', close, children, onClick, onKeyDown, onDoubleClick }: { className?: string; close: () => void; children: ReactNode; onClick?: (ev: React.MouseEvent) => boolean | void; onKeyDown?: (ev: React.KeyboardEvent) => void; onDoubleClick?: (ev: React.MouseEvent) => void }) {
  return <div className={className} onDoubleClick={onDoubleClick}
    onClick={ev => { if (onClick && onClick(ev)) return; if (ev.target === ev.currentTarget || (ev.target as Element).closest('[data-x]')) close(); }}
    onKeyDown={ev => { if (ev.key === 'Escape') { close(); return; } if (onKeyDown) onKeyDown(ev); }}>{children}</div>;
}
const useFocus = <T extends HTMLElement>() => { const r = useRef<T>(null); useEffect(() => { r.current?.focus(); }, []); return r; };

/** asks before something that cannot be undone from the page, e.g. deleting a scene */
function ConfirmDlg({ d, close }: { d: Dlg; close: () => void }) {
  const c = useFocus<HTMLButtonElement>();
  return <Modal close={close}><div role="alertdialog" aria-modal="true" aria-label={d.title}>
    <h2>{d.title}</h2><p className="sub" style={{ margin: '8px 0 0', maxWidth: '420px' }}>{d.text}</p>
    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px', marginTop: '16px' }}><button className="btn" data-x="" ref={c}>Cancel</button>
      <button className="btn dng" id="cfOk" onClick={() => { close(); d.act?.(); }}>{d.ok || 'OK'}</button></div>
  </div></Modal>;
}

function KeysDlg({ quick, close }: { quick: boolean; close: () => void }) {
  const x = useFocus<HTMLButtonElement>(), title = quick ? 'Quick start' : 'Keyboard shortcuts';
  return <Modal close={close}><div role="dialog" aria-modal="true" aria-label={title}>
    <div style={{ display: 'flex', alignItems: 'center' }}><h2 style={{ flex: 1 }}>{title}</h2><button className="ib" data-x="" title="Close" ref={x} {...ic('x', 16)} /></div>
    {quick ? <div className="keys" style={{ marginTop: '12px' }}>{QUICK.map(([k, v]) => <Fragment key={k}><kbd style={{ justifySelf: 'start' }}>{k}</kbd><span>{v}</span></Fragment>)}</div>
      : <div className="kgrp">{KEYS.map(([h, rows]) => <section key={h}><h3>{h}</h3><div className="keys">{rows.map(([k, v]) => <Fragment key={k}><kbd>{k}</kbd><span>{v}</span></Fragment>)}</div></section>)}</div>}
  </div></Modal>;
}

const SIZES = [[1920, 1080], [1280, 720], [2560, 1440], [3840, 2160], [1080, 1920]];
function CanvasDlg({ close }: { close: () => void }) {
  const w = useFocus<HTMLInputElement>(), h = useRef<HTMLInputElement>(null), S = lib.S;
  const click = (ev: React.MouseEvent) => {
    const t = ev.target as HTMLElement, p = t.closest<HTMLElement>('[data-w]');
    if (p) { w.current!.value = p.dataset.w!; h.current!.value = p.dataset.h!; return true; }
    if (t.id === 'cvOk') { const a = w.current!.value, b = h.current!.value; close(); lib.setCanvas(a, b); return true; }
  };
  return <Modal close={close} onClick={click}><div role="dialog" aria-modal="true" aria-label="Canvas size">
    <div style={{ display: 'flex', alignItems: 'center', marginBottom: '12px' }}><b style={{ flex: 1, fontSize: '14px' }}>Canvas size</b><button className="ib" data-x="" aria-label="Close" {...ic('x', 14)} /></div>
    <div className="f2"><label className="f"><span className="sc">Width</span><input className="in" type="number" id="cvW" defaultValue={S.cw} ref={w} /></label><label className="f"><span className="sc">Height</span><input className="in" type="number" id="cvH" defaultValue={S.ch} ref={h} /></label></div>
    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', margin: '10px 0' }}>{SIZES.map(([a, b]) => <button key={a + 'x' + b} className="btn" data-w={a} data-h={b}>{`${a}×${b}`}</button>)}</div>
    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px', marginTop: '12px' }}><button className="btn" data-x="">Cancel</button><button className="btn pri" id="cvOk">Apply</button></div>
  </div></Modal>;
}

/** A scene drawn by the overlay renderer, scaled to the width of its box. */
function Thumb({ els }: { els: El[] | null }) {
  const box = useRef<HTMLSpanElement>(null), S = lib.S;
  useLayoutEffect(() => {
    const fit = () => { const v = box.current; if (v) (v.firstChild as HTMLElement).style.transform = 'scale(' + (v.clientWidth / S.cw) + ')'; };
    fit(); addEventListener('resize', fit); return () => removeEventListener('resize', fit);
  });
  return <span className="tplv" ref={box}><span className="tplst" style={{ width: px(S.cw), height: px(S.ch) }} {...svg(els ? lib.pageHTML({ els }, true) : '')} /></span>;
}
interface Tpl { id: string; name: string; cat?: string; build: () => El[] }
function TplDlg({ start, close }: { start: boolean; close: () => void }) {
  const T: Tpl[] = lib.TEMPLATES, S = lib.S;
  const cats = ['All', ...new Set(T.map(t => t.cat || 'Other'))];
  const built = useRef<Record<string, El[]>>({});
  const els = (id: string) => built.current[id] || (built.current[id] = (T.find(t => t.id === id) || { build: () => [] }).build());
  const nameOf = (id: string) => id === 'blank' ? 'Blank scene' : T.find(t => t.id === id)!.name;
  const count = (id: string) => id === 'blank' ? 0 : els(id).length;
  const [cat, setCat] = useState('All'), [q, setQ] = useState(''), [pick, setPick] = useState(T[0] ? T[0].id : 'blank');
  const [picks, setPicks] = useState<string[]>([]), [name, setName] = useState(() => nameOf(T[0] ? T[0].id : 'blank'));
  const grid = useRef<HTMLDivElement>(null);
  const list = T.filter(t => (cat === 'All' || (t.cat || 'Other') === cat) && (!q || (t.name + ' ' + (t.cat || '')).toLowerCase().includes(q)));
  const ids = [...(cat === 'All' && !q ? ['blank'] : []), ...list.map(t => t.id)];
  const on = (id: string) => start ? picks.includes(id) : id === pick;
  const select = (id: string, toggle?: boolean) => {
    setPick(id); if (!start) setName(nameOf(id));
    if (start && toggle) setPicks(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id]);
  };
  // the old dialog picked the first card when the picked one was filtered out
  useEffect(() => { if (!start && ids.length && !ids.includes(pick)) select(ids[0]); });
  useEffect(() => { const g = grid.current!; const sc = g.querySelector<HTMLElement>('[aria-selected=true]'); (sc || g.firstChild as HTMLElement)?.focus(); }, []);
  const go = (id = pick, n = name) => {
    if (start) { if (!picks.length) return; close(); lib.startWith(picks); return; }
    close(); lib.useTemplate(id, n === nameOf(id) ? '' : n);
  };
  const click = (ev: React.MouseEvent) => {
    const t = ev.target as HTMLElement, c = t.closest<HTMLElement>('[data-cat]');
    if (c) { setCat(c.dataset.cat!); return true; }
    const card = t.closest<HTMLElement>('[data-tpl]');
    if (card) { select(card.dataset.tpl!, true); return true; }
    if (t.closest('[data-go]')) { go(); return true; }
  };
  const key = (ev: React.KeyboardEvent) => {
    const t = ev.target as HTMLElement;
    if (ev.key === ' ' && start && t.closest('[data-tpl]')) { ev.preventDefault(); select(t.closest<HTMLElement>('[data-tpl]')!.dataset.tpl!, true); return; }
    if (ev.key === 'Enter' && !t.closest('[data-x]')) { ev.preventDefault(); go(); return; }
    if (/^Arrow(Left|Right)$/.test(ev.key) && !t.matches('input')) {
      let i = ids.indexOf(pick) + (ev.key === 'ArrowRight' ? 1 : -1); i = Math.max(0, Math.min(ids.length - 1, i));
      select(ids[i]); grid.current!.querySelector<HTMLElement>('[data-tpl="' + ids[i] + '"]')?.focus(); ev.preventDefault();
    }
  };
  const dbl = (ev: React.MouseEvent) => { if (start) return; const t = (ev.target as HTMLElement).closest<HTMLElement>('[data-tpl]'); if (t) go(t.dataset.tpl!, nameOf(t.dataset.tpl!)); };
  const card = (id: string, cls = '') => <button key={id} className={'tplc' + cls} role="option" data-tpl={id} aria-selected={on(id)}><Thumb els={id === 'blank' ? null : els(id)} /><b>{nameOf(id)}</b><small>{`${S.cw} × ${S.ch}` + (id === 'blank' ? '' : ' · ' + count(id) + ' layers')}</small></button>;
  const TT = start ? 'Choose scenes' : 'New scene', pv = start && !picks.includes(pick) ? picks[picks.length - 1] : pick;
  return <Modal className={'modal tplm' + (start ? ' multi' : '')} close={close} onClick={click} onKeyDown={key} onDoubleClick={dbl}>
    <div role="dialog" aria-modal="true" aria-label={TT} className="tpld">
      <header className="tplh"><h2>{TT}</h2><nav className="tplcats" role="tablist">{cats.map(c => <button key={c} role="tab" data-cat={c} aria-selected={c === cat}>{c}</button>)}</nav>
        <input className="in tplq" type="search" placeholder="Search templates" aria-label="Search templates" spellCheck={false} onInput={ev => setQ((ev.target as HTMLInputElement).value.trim().toLowerCase())} /><button className="ib" data-x="" title="Close (Esc)" {...ic('x', 16)} /></header>
      <div className="tplbody"><section className="tplmain"><div className="tpll">Templates <em>{'(' + list.length + ')'}</em></div>
        <div className="tplg" role="listbox" aria-label="Templates" ref={grid}>{cat === 'All' && !q && card('blank', ' blank')}{list.map(t => card(t.id))}{!list.length && q && <p className="tplnone">{'No templates match “' + q + '”'}</p>}</div></section>
        <aside className="tplside"><div className="tpll">{start ? 'Selected' : 'Details'}</div>
          <div className="tplpv">{start && !picks.length ? <div className="tplempty"><b>Nothing selected yet</b><span>Click the templates you want. Each one becomes a scene.</span></div> : <Thumb key={pv} els={pv === 'blank' ? null : els(pv)} />}</div>
          {start ? <ol className="tplpicked">{picks.map(id => <li key={id}>{nameOf(id)}</li>)}</ol> : <label className="f">Name<input className="in" data-tn="" spellCheck={false} value={name} onChange={ev => setName(ev.target.value)} /></label>}
          {!start && <dl className="tplmeta"><dt>Size</dt><dd>{`${S.cw} × ${S.ch} px`}</dd><dt>Layers</dt><dd data-tl="">{count(pick)}</dd></dl>}
          {start && <p className="tplhint" hidden={!!picks.length}>Choose at least one template to create scenes, or Skip to start with an empty project.</p>}
          <div className="tplbtns"><button className="btn" data-x="">{start ? 'Skip' : 'Cancel'}</button><button className="btn pri" data-go="" disabled={start && !picks.length}>{start && picks.length > 1 ? 'Create ' + picks.length + ' scenes' : 'Create'}</button></div>
        </aside></div></div></Modal>;
}

export function Dialogs() {
  useGen('dlg');
  const close = (d: Dlg) => () => { ui.dlgs = ui.dlgs.filter(x => x !== d); redraw('dlg'); };
  return createPortal(<>{ui.dlgs.map(d => d.kind === 'canvas' ? <CanvasDlg key={d.id} close={close(d)} />
    : d.kind === 'tpl' ? <TplDlg key={d.id} start={!!d.start} close={close(d)} />
    : d.kind === 'confirm' ? <ConfirmDlg key={d.id} d={d} close={close(d)} />
      : <KeysDlg key={d.id} quick={d.kind === 'quick'} close={close(d)} />)}</>, document.body);
}

// ---------- colour picker (Photoshop style) ----------
const hex2rgb = (h: string) => { const n = parseInt(String(h || '#FFFFFF').slice(1, 7), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgb2hex = (r: number, g: number, b: number) => '#' + [r, g, b].map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('').toUpperCase();
function rgb2hsv(r: number, g: number, b: number) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0; if (d) { h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; } return [h, mx ? d / mx : 0, mx]; }
function hsv2rgb(h: number, s: number, v: number) { const f = (n: number) => { const k = (n + h / 60) % 6; return (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255; }; return [f(5), f(3), f(1)]; }
const CP_EYE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m2 22 1-1h3l9-9"/><path d="M3 21v-3l9-9"/><path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3z"/></svg>';
const CP_FLDS = [['h', 'H', 360, 'Hue (°)'], ['s', 'S', 100, 'Saturation (%)'], ['bv', 'B', 100, 'Brightness (%)'], ['r', 'R', 255, 'Red'], ['g', 'G', 255, 'Green'], ['b', 'B', 255, 'Blue']] as const;

/** My colors row (legacy.js keeps the list and its edit mode: favs(), FAVE). */
function FavList() {
  const { f, fl, edit } = lib.favState(), max = lib.FAVMAX;
  return <div className="favsw"><div className="favh"><span>My colors</span>{!!f.length && <button type="button" data-favedit="">{edit ? 'Done' : 'Edit'}</button>}</div>
    <div className={'favl' + (edit ? ' edit' : '')}>{f.map((c: string, i: number) =>
      <button key={i} type="button" data-fav={i} className={i === fl ? 'flash' : undefined} style={css({ '--c': c })} title={edit ? 'Click to replace with the current colour' : c + ' · click to use'} aria-label={edit ? 'Replace ' + c + ' with the current colour' : 'Use ' + c}><i data-favdel={i} title="Remove" aria-label={'Remove ' + c}>×</i></button>)}
      {f.length < max && <button type="button" className="empty" data-favadd="" title="Save the current colour" aria-label="Save the current colour">+</button>}</div>
    {edit ? <div className="favhint">Click a swatch to replace it with the current colour.</div> : f.length ? null : <div className="favhint">Press + to keep the current colour here.</div>}</div>;
}

interface CpProps { hex: string; alpha: number; orig?: { hex: string; a: number }; change: (hex: string, a: number) => void; commit?: () => void; favChanged?: () => void; api?: (a: { set: (hx: string, al?: number) => void } | null) => void; root: (r: { ref: React.RefObject<HTMLDivElement | null>; body: ReactNode }) => ReactNode }
/** The picker; its events are native listeners on its own element, so the Properties listeners never see them. */
function ColorPicker(p: CpProps) {
  const [, force] = useReducer((x: number) => x + 1, 0);
  const ref = useRef<HTMLDivElement>(null), props = useRef(p); props.current = p;
  const st = useRef<{ h: number; s: number; v: number; a: number; o: { hex: string; a: number } } | null>(null);
  const set = (hx: string) => { const s = st.current!, [h, sa, v] = rgb2hsv(...hex2rgb(hx) as [number, number, number]); if (sa > 0 && v > 0) s.h = h; s.s = sa; s.v = v; };
  const hexOf = () => { const s = st.current!; return rgb2hex(...hsv2rgb(s.h, s.s, s.v) as [number, number, number]); };
  if (!st.current) { st.current = { h: 0, s: 0, v: 1, a: p.alpha ?? 1, o: { hex: '', a: 1 } }; set(p.hex); st.current.o = p.orig || { hex: hexOf(), a: st.current.a }; }
  const s = st.current, hx = hexOf(), [r, g, b] = hex2rgb(hx), rad = s.h * Math.PI / 180;
  const [fr, fg, fb] = hsv2rgb(s.h, s.s, 1).map(Math.round), [or, og, ob] = hex2rgb(s.o.hex);
  // number fields follow the colour, except the one being typed in
  useLayoutEffect(() => {
    const d = ref.current!, put = (k: string, v: string | number) => { const f = d.querySelector<HTMLInputElement>(`[data-cp=${k}]`); if (f && document.activeElement !== f) f.value = String(v); };
    put('h', Math.round(s.h) % 360); put('s', Math.round(s.s * 100)); put('bv', Math.round(s.v * 100)); put('r', r); put('g', g); put('b', b); put('hex', hx.slice(1)); put('a', Math.round(s.a * 100));
  });
  useEffect(() => {
    const d = ref.current!, P = () => props.current;
    const emit = () => P().change(hexOf(), st.current!.a), commit = () => { const c = P().commit; if (c) c(); };
    const favRe = () => { force(); const f = P().favChanged; if (f) f(); };
    const drag = (sel: string, fn: (x: number, y: number) => void) => {
      const z = d.querySelector<HTMLElement>(sel)!;
      z.addEventListener('pointerdown', ev => {
        ev.preventDefault(); try { z.setPointerCapture(ev.pointerId); } catch { /* */ }
        const mv = (e: PointerEvent) => { const bx = z.getBoundingClientRect(); fn(Math.max(0, Math.min(1, (e.clientX - bx.left) / bx.width)), Math.max(0, Math.min(1, (e.clientY - bx.top) / bx.height))); force(); emit(); };
        mv(ev); z.onpointermove = mv; z.onpointerup = z.onpointercancel = () => { z.onpointermove = null; z.onpointerup = z.onpointercancel = null; commit(); };
      });
    };
    const S = st.current!;
    drag('.cp-sb', (x, y) => { const dx = x - .5, dy = y - .5; S.s = Math.min(1, Math.hypot(dx, dy) * 2); if (S.s > 0.001) S.h = (Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360; if (S.v < 0.05) S.v = 1; });
    drag('.cp-vh', (_x, y) => { S.v = 1 - y; }); drag('.cp-va', (_x, y) => { S.a = Math.round((1 - y) * 100) / 100; });
    d.addEventListener('input', ev => {
      const t = ev.target as HTMLInputElement, k = t.dataset.cp; if (!k) return;
      if (k === 'hex') { const m = t.value.trim().match(/^#?([0-9a-f]{6})$/i); if (!m) return; set('#' + m[1]); }
      else {
        if (t.value === '') return; const v = +t.value;
        if (k === 'a') S.a = Math.max(0, Math.min(100, v)) / 100; else if (k === 'h') S.h = Math.max(0, Math.min(360, v)) % 360;
        else if (k === 's' || k === 'bv') S[k === 's' ? 's' : 'v'] = Math.max(0, Math.min(100, v)) / 100;
        else { const q = (c: string) => +d.querySelector<HTMLInputElement>(`[data-cp=${c}]`)!.value || 0; set(rgb2hex(q('r'), q('g'), q('b'))); }
      }
      force(); emit();
    });
    d.addEventListener('change', ev => { if ((ev.target as HTMLElement).dataset.cp) commit(); });
    d.addEventListener('contextmenu', ev => { const fv = (ev.target as Element).closest<HTMLElement>('[data-fav]'); if (!fv) return; ev.preventDefault(); ev.stopPropagation(); lib.favRemoveAt(+fv.dataset.fav!); favRe(); });
    d.addEventListener('click', async ev => {
      const t = ev.target as Element;
      if (t.closest('.favsw')) { if (lib.favEvent(ev, hexOf(), (c: string) => { set(c); force(); emit(); commit(); })) favRe(); return; }
      if (t.closest('.cp-cur')) { set(S.o.hex); S.a = S.o.a; force(); emit(); commit(); return; }
      if (t.closest('.cp-eye')) { try { const res = await new (window as any).EyeDropper().open(); const v: string = res.sRGBHex; set(/^#/.test(v) ? v : rgb2hex(...((v.match(/\d+/g) || [255, 255, 255]).map(Number) as [number, number, number]))); force(); emit(); commit(); } catch { /* cancelled */ } }
    });
    const api = P().api; if (api) api({ set: (h: string, al?: number) => { set(h); if (al != null) S.a = al; force(); } });
    return () => { const a = P().api; if (a) a(null); };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const body = <>
    <div className="cp-main"><div className="cp-sb" title="Hue · Saturation"><b style={{ opacity: 1 - s.v }} /><i style={{ left: 50 + s.s * 50 * Math.sin(rad) + '%', top: 50 - s.s * 50 * Math.cos(rad) + '%', background: hx }} /></div>
      <div className="cp-vh" title="Brightness" style={{ background: `linear-gradient(to bottom,rgb(${fr},${fg},${fb}),#000)` }}><i style={{ top: (1 - s.v) * 100 + '%' }} /></div>
      <div className="cp-va" title="Alpha"><b style={{ background: `linear-gradient(to bottom,rgb(${r},${g},${b}),rgba(${r},${g},${b},0))` }} /><i style={{ top: (1 - s.a) * 100 + '%' }} /></div>
      <div className="cp-side"><div className="cp-nc"><span>new</span><div className="cp-swp"><span className="cp-new" style={css({ '--c': `rgba(${r},${g},${b},${s.a})` })} /><button className="cp-cur" title="Back to the original colour" aria-label="Back to the original colour" style={css({ '--c': `rgba(${or},${og},${ob},${s.o.a})` })} /></div><span>current</span></div>
        {'EyeDropper' in window && <button className="ib cp-eye" title="Pick from screen" aria-label="Pick from screen" {...svg(CP_EYE)} />}</div></div>
    <div className="cp-nums">{CP_FLDS.map(([k, l, mx, t]) => <label key={k} className="cp-f" title={t}><span>{l}</span><input className="in" type="number" min="0" max={mx} data-cp={k} aria-label={t} /></label>)}</div>
    <div className="cp-hexrow"><span>#</span><input className="in" data-cp="hex" spellCheck={false} maxLength={7} aria-label="Hex" /><label className="cp-pc"><input className="in" type="number" min="0" max="100" data-cp="a" aria-label="Alpha" /><span>%</span></label></div>
    <FavList />
  </>;
  return <>{p.root({ ref, body })}</>;
}

/** Inline picker in Properties › Appearance (legacy.js: mountInlineCP decides if it is open and which colour). */
export function CpInline() {
  const g = useGen('cpin'), box = useRef<HTMLDivElement>(null);
  const c = lib.cpInline();
  useEffect(() => {   // clicks and typing in the picker are not edits of the Properties fields
    const b = box.current; if (!b) return;
    const tab = (ev: Event) => { const t = (ev.target as Element).closest<HTMLElement>('[data-cpk]'); if (t) lib.cpTab(t.dataset.cpk); ev.stopPropagation(); };
    const stop = (ev: Event) => ev.stopPropagation();
    b.addEventListener('click', tab); ['input', 'change', 'contextmenu'].forEach(n => b.addEventListener(n, stop));
    return () => { b.removeEventListener('click', tab); ['input', 'change', 'contextmenu'].forEach(n => b.removeEventListener(n, stop)); };
  }, []);
  return <div className="cpin" hidden={!c.open} ref={box}>{c.open && <Fragment key={g}>
    {c.ks.length > 1 && <div className="cpk" role="tablist">{c.ks.map((x: string) => <button key={x} type="button" role="tab" data-cpk={x} aria-selected={x === c.k} className={x === c.k ? 'on' : ''}>{lib.cpLab(x, c.e)}</button>)}</div>}
    <ColorPicker hex={c.e[c.k] || '#FFFFFF'} alpha={c.e[lib.ALPHA[c.k]] ?? 1} orig={c.orig} change={c.change} commit={c.commit} favChanged={() => { }} api={a => { lib.cpi = a && { ...a, k: c.k }; }}
      root={({ ref, body }) => <div className="cpw" ref={ref}>{body}</div>} />
  </Fragment>}</div>;
}

/** Pop-up picker (toolbar Fill / Stroke chips, or Properties when there is no inline picker). */
export function ColorPop() {
  const g = useGen('cpop'), o = ui.cpop;
  return o ? <CPop key={g} o={o} /> : null;
}
function CPop({ o }: { o: CpOpt }) {
  const ref = useRef<HTMLDivElement>(null), [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    const d = ref.current!, r = o.anchor.getBoundingClientRect(), W = d.offsetWidth, H = d.offsetHeight;
    let x = r.left - W - 10; if (x < 8) x = Math.min(innerWidth - W - 8, r.right + 10);
    setPos({ left: Math.max(8, x), top: Math.max(8, Math.min(r.top - 8, innerHeight - H - 8)) });
  }, [o]);
  useEffect(() => {
    const out = (ev: Event) => { if (ref.current && !ref.current.contains(ev.target as Node) && !o.anchor.contains(ev.target as Node)) lib.closeColor(); };
    const t = setTimeout(() => document.addEventListener('pointerdown', out, true));
    return () => { clearTimeout(t); document.removeEventListener('pointerdown', out, true); };
  }, [o]);
  const key = (ev: React.KeyboardEvent) => { if (ev.key === 'Escape' || ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); lib.closeColor(); o.anchor.focus(); } };
  return createPortal(<ColorPicker hex={o.hex} alpha={o.alpha} change={o.change} favChanged={() => { if (lib.S.sel) lib.renderIns(); }}
    root={({ ref: r, body }) => <div className="cpop ps" role="dialog" aria-label="Colour" onKeyDown={key} style={pos ? { left: px(pos.left), top: px(pos.top) } : undefined}
      ref={el => { ref.current = el; r.current = el; }}>{body}</div>} />, document.body);
}

// ---------- selection overlay on the canvas ----------
interface Geo { l: number; t: number; w: number; h: number; r?: number }
const boxStyle = (g: Geo) => ({ left: px(g.l), top: px(g.t), width: px(g.w), height: px(g.h), transform: g.r ? `rotate(${g.r}deg)` : undefined });
const HDL = [['nw', 0, 0], ['n', .5, 0], ['ne', 1, 0], ['e', 1, .5], ['se', 1, 1], ['s', .5, 1], ['sw', 0, 1], ['w', 0, .5]] as const;
function Handles({ g, rot }: { g: Geo; rot: boolean }) {
  const r = g.r || 0, a = r * Math.PI / 180, co = Math.cos(a), si = Math.sin(a), cx = g.l + g.w / 2, cy = g.t + g.h / 2, CUR = ['ew', 'nwse', 'ns', 'nesw'];
  const d = g.h / 2 + 24, kx = cx + Math.sin(a) * d, ky = cy - Math.cos(a) * d;
  return <>{HDL.map(([k, fx, fy]) => {
    const ox = (fx - .5) * g.w, oy = (fy - .5) * g.h, base = Math.atan2(fy - .5, fx - .5) * 180 / Math.PI, cur = CUR[((Math.round((base + r) / 45) % 4) + 4) % 4];
    return <div key={k} className="hdl" data-h={k} style={{ left: px(cx + ox * co - oy * si), top: px(cy + ox * si + oy * co), cursor: cur + '-resize', transform: r ? `rotate(${r}deg)` : undefined }} />;
  })}
    {rot && <><div className="rotln" style={{ left: px(cx), top: px(cy - d), height: px(d - g.h / 2), transformOrigin: `0 ${d}px`, transform: `rotate(${g.r || 0}deg)` }} /><div className="hdl rot" data-h="rot" title="Rotate · Shift snaps 15°" style={{ left: px(kx), top: px(ky) }} /></>}</>;
}
function Guides({ G }: { G: El | null }) {
  const { S, UI } = lib;
  if (S.clean || !UI.guides) return null;
  const g = lib.gds(), cv = document.getElementById('cv')!, W = cv.clientWidth, H = cv.clientHeight, toS = lib.toS;
  const tmp = G && G.mode === 'guide' && G.pos != null ? toS(G.axis === 'v' ? G.pos : 0, G.axis === 'h' ? G.pos : 0) : null;
  return <>{g.v.map((x: number, i: number) => <div key={'v' + i} className="ugd v" data-g={'v|' + i} style={{ left: px(toS(x, 0).x), top: 0, height: px(H) }} title={'X ' + Math.round(x)} />)}
    {g.h.map((y: number, i: number) => <div key={'h' + i} className="ugd h" data-g={'h|' + i} style={{ top: px(toS(0, y).y), left: 0, width: px(W) }} title={'Y ' + Math.round(y)} />)}
    {tmp && (G!.axis === 'v' ? <div className="ugd v tmp" style={{ left: px(tmp.x), top: 0, height: px(H) }} /> : <div className="ugd h tmp" style={{ top: px(tmp.y), left: 0, width: px(W) }} />)}</>;
}
function OverlayBody() {
  const { S } = lib, { G, TE } = lib.gs(), t = lib.tnow(), ss: string[] = lib.sels(), toS = lib.toS;
  const out: ReactNode[] = [];
  if (S.hover && !ss.includes(S.hover) && lib.byId(S.hover) && !G) out.push(<div key="hov" className="hov" style={boxStyle(lib.boxGeom(lib.byId(S.hover), t))} />);
  if (ss.length === 1) {
    const e = lib.byId(ss[0]), g: Geo = lib.boxGeom(e, t);
    out.push(<div key="box" className={'box' + (e.parent ? ' sub' : '')} style={boxStyle(g)} />);
    if (!lib.locked(e) && !TE) out.push(<Handles key="h" g={g} rot />);
    if (G && (G.mode === 'resize' || G.mode === 'move')) out.push(<div key="szt" className="szt" style={{ left: px(g.l + g.w / 2), top: px(g.t + g.h + 8) }}>{G.mode === 'move' ? `X ${Math.round(e.x)}  Y ${Math.round(e.y)}` : `${Math.round(e.w)} × ${Math.round(e.h)}`}</div>);
  } else if (ss.length > 1) {
    ss.forEach(id => out.push(<div key={'m' + id} className="box multi" style={boxStyle(lib.boxGeom(lib.byId(id), t))} />));
    const roots = lib.rootsOf(ss), b = lib.unionBox(roots.map((e: El) => lib.wbox(e, t))), p = toS(b.x, b.y);
    if (!roots.some(lib.locked)) out.push(<Handles key="h" g={{ l: p.x, t: p.y, w: b.w * lib.V.z, h: b.h * lib.V.z, r: 0 }} rot={false} />);
  }
  if (G && G.guides) G.guides.forEach((gd: El, i: number) => {
    if (gd.v) { const a = toS(gd.v, 0), b = toS(gd.v, S.ch); out.push(<div key={'g' + i} className="gd v" style={{ left: px(a.x), top: px(a.y), height: px(b.y - a.y) }} />); }
    else { const a = toS(0, gd.h), b = toS(S.cw, gd.h); out.push(<div key={'g' + i} className="gd h" style={{ left: px(a.x), top: px(a.y), width: px(b.x - a.x) }} />); }
  });
  if (G && (G.mode === 'marquee' || G.mode === 'draw')) {
    const a = toS(Math.min(G.p0.x, G.p1.x), Math.min(G.p0.y, G.p1.y)), b = toS(Math.max(G.p0.x, G.p1.x), Math.max(G.p0.y, G.p1.y));
    out.push(<div key="mq" className={G.mode === 'draw' ? 'drawg' : 'mq'} style={{ left: px(a.x), top: px(a.y), width: px(b.x - a.x), height: px(b.y - a.y) }} />);
  }
  return <><Guides G={G} />{out}</>;
}
export function Overlay() {
  const g = useGen('ovl'), S = lib.S;
  return <div className="ovl" id="ovl">{!!g && !S.clean && S.tab === 'layouts' && <Fragment key={g}><OverlayBody /></Fragment>}</div>;
}

// ---------- inline text editing (double-click a text layer) ----------
export function TextEdit() {
  const g = useGen('te'), te = g ? lib.gs().TE : null;
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => { if (te && ref.current) { ref.current.value = te.e.text; ref.current.focus(); ref.current.select(); } }, [te]);
  if (!te) return null;
  const { e, g: b } = te, V = lib.V;
  return <textarea key={g} className="tedit" ref={ref} spellCheck={false}
    style={{ left: px(b.l), top: px(b.t), width: px(Math.max(40, b.w)), height: px(b.h), fontSize: px(e.size * V.z * (e.sx ?? 1)), textAlign: e.align || 'center', fontFamily: '"Barlow Condensed","Kanit",sans-serif', lineHeight: px(b.h) }}
    onInput={ev => { e.text = (ev.target as HTMLTextAreaElement).value.replace(/\n/g, ' '); lib.renderStage(); }}
    onKeyDown={k => { k.stopPropagation(); if (k.key === 'Enter' && !k.shiftKey) { k.preventDefault(); lib.commitText(); } else if (k.key === 'Escape') { k.preventDefault(); lib.commitText(true); } }}
    onBlur={() => lib.commitText()} />;
}
