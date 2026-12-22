// Overlay Studio panels (SYSTEM-DOC section 12): top bar, tools, options bar, scene tabs, Layers, Properties,
// preview bar. Each panel draws itself from the editor state in legacy.js (`lib`) when legacy.js calls
// redraw('<panel>'); its content is keyed by that count, so it is built fresh each time, as before.
// legacy.js still handles the clicks and typing in these panels (listeners on the panel elements), and still
// draws the canvas, the selection handles, the rulers, the colour picker, menus and dialogs.
import { Fragment, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { lib, ui, useGen } from './store';
import { CpInline } from './overlays';

/* eslint-disable @typescript-eslint/no-explicit-any */
type El = Record<string, any>;
type Bind = Record<string, any>;

/** An icon (an <svg> string from legacy.js) as the only content of its element. */
const svg = (html: string) => ({ dangerouslySetInnerHTML: { __html: html } });
const ic = (k: string, s?: number) => svg(lib.ic(k, s));
const css = (o: Record<string, string | number>) => o as CSSProperties;
const Kic = ({ k }: { k: string }) => <span className={'ki ' + k} {...ic(lib.KI[k] || 'rect', 13)} />;
const kindOf = (e: El) => e.shape === 'ellipse' && e.kind === 'panel' ? 'ellipse' : e.kind;
const Opts = ({ list }: { list: [string, string][] }) => <>{list.map(([v, l]) => <option key={v} value={v}>{l ?? v}</option>)}</>;

// ---------- top bar ----------
export function SaveBtn() {
  useGen('top');
  const S = lib.S, dd = S && (S.dirty || S.setDirty);
  if (!S) return <button className="btn" id="saveBtn" title="Save (Ctrl+S)">Save</button>;
  return <button className={'btn' + (dd ? ' pri dirty' : ' done')} id="saveBtn" title={dd ? 'Save (Ctrl+S) · unsaved changes' : 'All changes saved'}>{dd ? 'Save' : 'Saved'}</button>;
}
export function DocTxt() {
  useGen('top');
  const S = lib.S;
  return <span className="doc" id="docTxt">{S && S.tab === 'layouts' && <><b>{lib.page().name}</b>{` · ${S.cw}×${S.ch}`}</>}</span>;
}
function pill() {
  const L = lib.L;
  if (!L) return { live: false, txt: 'Sample data', tip: undefined as string | undefined, file: false };
  const src = L.src || lib.dataSrc(), live = src === 'live';
  const txt = src === 'file' ? 'File · ' + (L.fileName || 'snapshot') : live ? 'Live data' : 'Sample data';
  const tip = live ? 'Receiving the game' : src === 'file' ? 'Previewing a snapshot file' : 'No game data · showing a sample for this scene';
  return { live, txt, tip, file: src === 'file' };
}
/** the tournament's game whose teams and players the canvas shows (only when the studio was opened from a tournament) */
export function TourPill() {
  useGen('pill');
  const TD = lib.TD; if (!TD || !TD.got || !TD.games.length) return null;
  const g = lib.tourPick();
  return <button className="dsrc tsrc" id="tourPill" aria-haspopup="menu" onClick={e => { const r = e.currentTarget.getBoundingClientRect(); lib.tourMenu(r.left, r.bottom + 4); }} title={g ? `Teams and players from ${TD.name}: ${g.label}. Click to pick another match` : 'Showing sample teams. Click to use a match of the tournament'}>
    <span className="dsrc-k">{g ? 'Tournament' : 'Teams'}</span><span id="tourTxt2">{g ? g.label : 'Sample teams'}</span><span className="dsrc-c" aria-hidden="true">▾</span></button>;
}
export function DataPill() {
  const g = useGen('pill'), p = pill();
  return <button className={'dsrc' + (p.file ? ' file' : '')} id="dataPill" aria-haspopup="menu" title={g ? p.tip : 'Preview data'}><span className={'dot' + (g && !p.live ? ' idle' : '')} id="dataDot" /><span id="dataTxt">{p.txt}</span></button>;
}

// ---------- tools (left of the options bar) ----------
export function Tools() {
  const g = useGen('tools'); useGen('fs');
  const S = lib.S;
  if (!g) return <div className="tools" id="tools" role="toolbar" aria-label="Tools" />;
  const e = S.sel && lib.byId(S.sel);
  const fill = e && e.kind !== 'group' ? e.color || '#FFFFFF' : '#FFFFFF', st = e && e.sw > 0 ? e.scol || '#FFFFFF' : null;
  return <div className="tools" id="tools" role="toolbar" aria-label="Tools"><Fragment key={g}>
    {lib.TOOLS.map(([k, l, s]: string[], i: number) => k === '-' ? <hr key={i} /> :
      <button key={k} className="tool" data-tool={k} aria-pressed={S.tool === k} title={`${l} Tool${s ? ` (${s.split(' ·')[0]})` : ''}`} aria-label={`${l} Tool`} {...ic(lib.TIC[k], 18)} />)}
    <div className="fsw" id="fsw"><button className="fsf" title="Fill" aria-label="Fill" data-fsb="color" style={{ background: fill }} /><button className={'fss' + (st ? '' : ' none')} title="Stroke" aria-label="Stroke" data-fsb="scol" style={css({ '--c': st || '#fff' })} /></div>
  </Fragment></div>;
}

// ---------- options bar ----------
const ALIGN = [['al', 'l', 'Align left'], ['ac', 'c', 'Align horizontal centers'], ['ar', 'r', 'Align right'], ['at', 't', 'Align top'], ['am', 'm', 'Align vertical centers'], ['ab', 'b', 'Align bottom'], ['dh', 'dh', 'Distribute horizontally'], ['dv', 'dv', 'Distribute vertically']];
export function OptsBar() {
  const g = useGen('opts');
  if (!g) return <div className="opts" id="opts" />;
  const { S, UI, V } = lib, roots = lib.rootsOf(lib.sels()), n = roots.length;
  const to = (k: number) => k < 6 ? (n === 1 ? (roots[0]?.parent ? ' (to group)' : ' (to canvas)') : ' (to the biggest layer)') : '';
  return <div className="opts" id="opts"><Fragment key={g}>
    {S.tool === 'move' && <>
      <span className="lbl">Auto-select</span>
      <div className="seg"><button data-o="auto" data-v="group" aria-pressed={UI.auto === 'group'} title="Click selects the whole group">Group</button><button data-o="auto" data-v="layer" aria-pressed={UI.auto === 'layer'} title="Click selects a single layer">Layer</button></div>
      {!!n && <><span className="sep" /><div className="algn">{ALIGN.filter((_, k) => k < 6 || n >= 3).map(([i, m, t], k) => <Fragment key={m}>
        {k === 6 && <span className="sep" />}<button className="ib" data-align={m} title={t + to(k)} {...ic(i, 16)} /></Fragment>)}</div></>}
      <span className="sep" /><label className="ck" title="Smart guides (Ctrl+U)"><input type="checkbox" data-o="snap" defaultChecked={!!UI.snap} />Smart guides</label>
    </>}
    <span className="sp" />
    <span className="sep" /><button className="ib" data-o="zout" title="Zoom out (Ctrl+−)" {...ic('minus', 15)} /><input className="zm" data-o="zf" defaultValue={Math.round(V.z * 100) + '%'} aria-label="Zoom" title="Zoom" spellCheck={false} /><button className="ib" data-o="zin" title="Zoom in (Ctrl++)" {...ic('plus', 15)} /><button className="ib" data-o="fit" title="Fit on screen (Ctrl+0)" {...ic('fit', 15)} />
  </Fragment></div>;
}

// ---------- scene tabs ----------
export function SceneTabs() {
  const g = useGen('pages'), S = lib.S;
  return <div className="dtabbar">
    <div className="dtabs" id="pages" role="tablist">{!!g && <Fragment key={g}>{S.pages.map((p: El) =>
      <button key={p.id} className={'pg' + (p.id === S.cur ? ' on' : '')} role="tab" aria-selected={p.id === S.cur} data-page={p.id} draggable title={p.name}>{ui.ren?.kind === 'page' && ui.ren.id === p.id ? <RenameBox value={p.name} done={v => lib.renPage(p, v)} /> : <b>{p.name}</b>}<i>{p.els.length}</i>
        {S.pages.length > 1 && <span className="pgx" role="button" data-close={p.id} title="Close scene" aria-label={'Close ' + p.name} {...ic('x', 12)} />}</button>)}</Fragment>}</div>
    {g ? <button className="ib" id="addPage" title="New scene" {...ic('plus', 15)} /> : <button className="ib" id="addPage" title="New scene" />}
    {g ? <button id="copyPage" hidden {...ic('copy', 15)} /> : <button id="copyPage" hidden />}
    {g ? <button id="delPage" hidden disabled={S.pages.length < 2} {...ic('trash', 15)} /> : <button id="delPage" hidden />}
  </div>;
}

/** Rename box that replaces a scene tab or layer name (double-click): Enter or leaving it saves, Esc cancels. */
function RenameBox({ value, done, cls, stop }: { value: string; done: (v: string | null) => void; cls?: string; stop?: boolean }) {
  const end = (v: string | null) => { if (!ui.ren) return; ui.ren = null; done(v); };
  return <input className={cls} defaultValue={value} ref={i => { if (i && document.activeElement !== i) { i.focus(); i.select(); } }}
    onKeyDown={k => { if (stop) k.stopPropagation(); if (k.key === 'Enter') (k.target as HTMLInputElement).blur(); if (k.key === 'Escape') end(null); }}
    onBlur={ev => end(ev.target.value)} />;
}

// ---------- layers ----------
export function LayCount() {
  const g = useGen('tree');
  return <em id="layCount">{g ? lib.page().els.length : null}</em>;
}
export function LayerTree() {
  const g = useGen('tree');
  if (!g) return <div className="tree" id="tree" role="tree" />;
  const { S, IC, TGL } = lib, p = lib.page(), ss: string[] = lib.sels(), rows: [El, number][] = lib.layRows();
  const tip = (e: El) => e.binds.map((b: Bind) => (b.field === 'custom.' ? (b.custom || 'JSON key') : lib.fl(b.field)) + ' → ' + (TGL[b.target] || b.target)).join('\n');
  return <div className="tree" id="tree" role="tree"><Fragment key={g}>
    {rows.length ? rows.map(([e, d]) => {
      const hasK = p.els.some((c: El) => c.parent === e.id), on = ss.includes(e.id);
      return <div key={e.id} className={'row' + (on ? ' on' : '') + (e.vis ? '' : ' off')} data-id={e.id} draggable role="treeitem" aria-selected={on}>
        <button className="vb" data-vis="" title={(e.vis ? 'Hide' : 'Show') + ' layer'} {...svg(e.vis ? IC.eye : IC.eyeOff)} /><span style={{ width: d * 14 + 'px', flex: 'none' }} />
        <button className="car" data-tog="" style={{ visibility: hasK ? 'visible' : 'hidden' }} aria-label="Expand">{S.open[e.id] ? '▼' : '▶'}</button><Kic k={kindOf(e)} />{ui.ren?.kind === 'layer' && ui.ren.id === e.id ? <RenameBox cls="ren" stop value={e.name} done={v => lib.renLayer(e, v)} /> : <span className="nm" title="Double-click to rename">{e.name}</span>}
        {!!e.binds.length && <span className="badge ln" data-jump="" role="button" title={tip(e)} {...svg(IC.link)} />}{lib.hasAnim(e) && <span className="badge anim" title="Animated" {...ic('kf', 11)} />}
        <button className={'lb' + (e.lock ? ' on' : '')} data-lock="" title={(e.lock ? 'Unlock' : 'Lock') + ' layer'} {...svg(e.lock ? IC.lock : IC.unlock)} /></div>;
    }) : <p className="empty" style={{ marginTop: '10px' }}>No layers. Pick the Rectangle, Ellipse or Text tool and draw on the canvas.</p>}
  </Fragment></div>;
}
export function LayerButtons() {
  const g = useGen('ready');
  return <div className="pf"><button className="ib" id="lGroup" title="New group (Ctrl+G)" {...(g ? ic('folder', 15) : {})} /><button className="ib" id="lDup" title="Duplicate layer (Ctrl+J)" {...(g ? ic('copy', 15) : {})} /><button className="ib" id="lDel" title="Delete layer" {...(g ? ic('trash', 15) : {})} /></div>;
}

// ---------- properties ----------
interface NumO { step?: number | string; min?: number; max?: number; ph?: string; suf?: string; tip?: string }
const val = (v: unknown) => v === '' || v == null ? '' : lib.r2(v);
const Numi = ({ k, l, v, o = {} }: { k: string; l: string; v: unknown; o?: NumO }) =>
  <label className="fi" title={o.tip}><span className="sc">{l}</span><input className="in" type="number" data-k={k} defaultValue={val(v)} step={o.step || undefined} min={o.min} max={o.max} placeholder={o.ph || undefined} aria-label={o.tip || l} />{o.suf && <i>{o.suf}</i>}</label>;
const Num = ({ k, l, v, o = {} }: { k: string; l: string; v: unknown; o?: NumO }) =>
  <label className="f"><span className="sc" title="Drag to change · Shift = ×10">{l}</span><input className="in" type="number" data-k={k} defaultValue={val(v)} step={o.step || undefined} min={o.min} max={o.max} placeholder={o.ph || undefined} /></label>;
function ColorRow({ e, k, lab }: { e: El; k: string; lab: string }) {
  useGen('cpin');
  const a = lib.ALPHA[k], h = e[k] || '#FFFFFF', al = e[a] ?? 1, n = lab || 'Shadow', c = lib.cpInline(), on = c.open && c.k === k;
  return <div className="cr">{lab && <span className="crl">{lab}</span>}<button type="button" className={'swb' + (on ? ' on' : '')} data-cpick={k} style={css({ '--c': lib.rgba(h, al) })} aria-label={n + ' color'} aria-expanded={on} /><input className="in" data-hex={k} defaultValue={h} spellCheck={false} aria-label={n + ' hex'} /><label className="fi fa" title="Opacity of this color"><input className="in" type="number" min="0" max="100" data-alpha={a} defaultValue={Math.round(al * 100)} aria-label={n + ' opacity'} /><i>%</i></label></div>;
}
function Sec({ id, title, children, meta, act }: { id: string; title: string; children?: ReactNode; meta?: string; act?: ReactNode }) {
  return <details className="sec" data-sec={id} open={!lib.S.secOff[id]}><summary>{title}{meta && <em>{meta}</em>}{act}</summary>{children && <div className="sb">{children}</div>}</details>;
}
const Seg = ({ cmd, list, cur }: { cmd: string; list: string[][]; cur: string }) =>
  <div className="seg">{list.map(([k, l]) => <button key={k} data-cmd={cmd} data-v={k} aria-pressed={cur === k}>{l}</button>)}</div>;

function CmpField({ b, i }: { b: Bind; i: number }) {
  const L: string[][] | undefined = lib.ENUMV[b.field], id = `b${i}-cmp`;
  if (!L) return <label className="f">Value<input className="in" data-b={i} data-bk="cmp" id={id} defaultValue={b.cmp} placeholder="Type a value" spellCheck={false} /></label>;
  const known = L.some(([v]) => v === b.cmp);
  return <><label className="f">Value<select className="in" data-b={i} data-bk="cmp" id={id} defaultValue={known ? b.cmp : lib.OTHERV}><Opts list={L as [string, string][]} /><option value={lib.OTHERV}>Other…</option></select></label>
    {!known && <label className="f">Other value<input className="in" data-b={i} data-bk="cmp" id={id + '-o'} defaultValue={b.cmp} placeholder="Type a value" spellCheck={false} /></label>}</>;
}
function BindCard({ e, b, i }: { e: El; b: Bind; i: number }) {
  const { TGL, RLL } = lib;
  const isP = b.field.startsWith('player.'), isT = b.field.startsWith('team.'), isC = b.field === 'custom.';
  const showRule = b.target !== 'Opacity' && (b.target === 'Visible' || b.rule !== 'Value');
  const who = isP ? ' · ' + (lib.PLAYERS.find(([v]: string[]) => v === b.player) || ['', b.player])[1] : isT ? ' · ' + (b.team === 'red' ? 'Red' : 'Blue') : '';
  const ttl = (isC ? (b.custom || 'JSON key') : lib.fl(b.field)) + who + ' → ' + (TGL[b.target] || b.target);
  const rules: string[] = lib.rulesFor(b.field), rl = rules.includes(b.rule) ? rules : [...rules, b.rule];
  return <div className="bcard"><header><span className="bt" title={ttl}>{ttl}</span><button className="ib" data-cmd="rmb" data-i={i} title="Remove" aria-label="Remove" {...ic('trash', 14)} /></header>
    <label className="f">Data<select className="in" data-b={i} data-bk="field" id={`b${i}-field`} title={b.field} defaultValue={b.field}>{Object.entries(lib.FIELDS as Record<string, string[]>).map(([gr, ks]) =>
      <optgroup key={gr} label={gr}>{ks.map(k => <option key={k} value={k}>{lib.fl(k)}</option>)}</optgroup>)}</select></label>
    {isC && <label className="f">JSON key<input className="in" data-b={i} data-bk="custom" id={`b${i}-custom`} defaultValue={b.custom} spellCheck={false} placeholder="tournament.name" /></label>}
    {isP && <label className="f">Player<select className="in" data-b={i} data-bk="player" id={`b${i}-player`} defaultValue={b.player}><Opts list={lib.PLAYERS} /></select></label>}
    {isT && <label className="f">Team<select className="in" data-b={i} data-bk="team" id={`b${i}-team`} defaultValue={b.team}><Opts list={[['blue', 'Blue'], ['red', 'Red']]} /></select></label>}
    <label className="f">Use for<select className="in" data-b={i} data-bk="target" id={`b${i}-target`} defaultValue={b.target}><Opts list={lib.TARGETS.map((t: string) => [t, TGL[t]])} /></select></label>
    {showRule && <label className="f">Show when<select className="in" data-b={i} data-bk="rule" id={`b${i}-rule`} defaultValue={b.rule}><Opts list={rl.map(r => [r, RLL[r]] as [string, string])} /></select></label>}
    {['Equals', 'NotEquals', 'Contains'].includes(b.rule) && <CmpField b={b} i={i} />}
    {b.target === 'Asset' && !/items/.test(b.field) && lib.OR.assetProfiles().length > 1 && <label className="f">Bundle<select className="in" data-b={i} data-bk="profile" id={`b${i}-profile`} defaultValue={b.profile || 'Default'} title="Overlays Asset bundle the picture comes from">
      <Opts list={(lib.OR.assetProfiles() as { id: string; name: string }[]).map(p => [p.id, p.name] as [string, string])} /></select></label>}
    {b.target === 'Asset' && <label className="f">When empty<select className="in" data-b={i} data-bk="empty" id={`b${i}-empty`} defaultValue={b.empty === 'hide' ? 'hide' : 'frame'}><Opts list={[['hide', 'Hide'], ['frame', 'Keep empty frame']]} /></select></label>}
    {b.target === 'Text' && <div className="f2"><label className="f">Show as<input className="in" data-b={i} data-bk="fmt" id={`b${i}-fmt`} defaultValue={b.fmt} spellCheck={false} title="{0} = the value" /></label><label className="f">When empty<input className="in" data-b={i} data-bk="miss" id={`b${i}-miss`} defaultValue={b.miss} /></label></div>}
    {b.target === 'Fill' && <><div className="f2"><label className="f"><span className="sc">Full bar (s)</span><input className="in" type="number" data-b={i} data-bk="fbMax" defaultValue={b.fbMax} /></label></div>
      <details className="subd"><summary>Ban / pick</summary><div className="f2"><label className="f"><span className="sc">Ban (s)</span><input className="in" type="number" data-b={i} data-bk="banMax" defaultValue={b.banMax} /></label><label className="f"><span className="sc">Pick (s)</span><input className="in" type="number" data-b={i} data-bk="pickMax" defaultValue={b.pickMax} /></label></div></details></>}
    <LiveVal e={e} b={b} i={i} /></div>;
}
/** What this binding shows now (redrawn when new data arrives). */
function LiveVal({ e, b, i }: { e: El; b: Bind; i: number }) {
  useGen('lv');
  const OR = lib.OR, r = OR.evalB(b), R = OR.resolve(e, [b]);
  let body: ReactNode;
  if (b.target === 'Asset') {
    if (!r.has || !R.akey) body = <span className="lvn">{`Empty · ${b.empty === 'hide' ? 'hidden' : 'empty frame'}`}</span>;
    else {
      const A = OR.findAsset(R.acat, R.akey, R.aprof), nm = R.label || r.raw;
      const U = A ? '' : OR.assetUrl(r.raw);
      body = A && (A.src || A.video) ? <><span className="lvimg">{A.src && <img src={A.src} alt="" />}</span><b>{nm}</b></>
        : U ? <><span className="lvimg"><img src={U} alt="" /></span><b>Picture from data</b></>
        : OR.hasAssets(R.acat) ? <b className="lvwarn">{'No image for ' + r.raw}</b> : <><b>{nm}</b>{' · image library not loaded'}</>;
    }
  } else if (!r.has) body = <span className="lvn">—</span>;
  else if (b.target === 'Fill') body = <><span className="lvbar"><i style={{ width: Math.round(R.pct * 100) + '%' }} /></span><b>{r.raw}</b></>;
  else body = <b>{b.target === 'Visible' ? (R.show ? 'Shown' : 'Hidden') : b.target === 'Opacity' ? Math.round(R.op * 100) + '%' : r.val}</b>;
  return <div className="lv" data-lv={i}>{body}</div>;
}
const EVFX_BTN = (i: number, k: string, v: string, on: boolean, l: string, x: object = {}) =>
  <button key={v} data-cmd="evset" data-i={i} data-evk={k} data-v={v} aria-pressed={on} {...x}>{l}</button>;
function EvCard({ e, ev, i }: { e: El; ev: El; i: number }) {
  const OR = lib.OR, play = OR.evPlay(ev), others = lib.page().els.filter((x: El) => x.id !== e.id && x.kind !== 'group');
  const dirs = ev.fx === 'slide' || ev.fx === 'wipe', ttl = lib.evTitle(e, ev);
  return <div className="evc"><header><span className="n">{i + 1}</span><span className="bt" title={ttl}>{ttl}</span>
    <button className="ib" data-cmd="evtest" data-i={i} title="Play this event on the canvas" aria-label="Play this event" {...ic('play', 14)} />
    <button className="ib" data-cmd="evdel" data-i={i} title="Remove event" aria-label="Remove event" {...ic('trash', 14)} /></header>
    <label className="f">Event<select className="in" data-ev={i} data-evk="on" defaultValue={ev.on}><Opts list={Object.entries(OR.EV_ON)} /></select></label>
    {lib.evOther(ev) && <label className="f">Watch layer<select className="in" data-ev={i} data-evk="other" defaultValue={ev.other || ''}><option value="">Choose a layer…</option><Opts list={others.map((x: El) => [x.id, x.name])} /></select></label>}
    <div className="f">Play<div className="seg">{Object.entries(OR.EV_PLAY as Record<string, string>).map(([k, l]) => EVFX_BTN(i, 'play', k, play === k, l))}</div></div>
    <div className="f">Transition<div className="evfx">{(lib.EVFX as string[][]).map(([k, l]) => EVFX_BTN(i, 'fx', k, (ev.fx || 'fade') === k, l))}</div></div>
    {dirs && <div className="evrow"><div className="f">Direction<div className="evdir">{(lib.EVDIRS as (string[] | null)[]).map((d, j) => d
      ? EVFX_BTN(i, 'dir', d[0], (ev.dir || 'right') === d[0], d[1], { title: d[0], disabled: ev.fx === 'wipe' && d[0].includes('-') })
      : <i key={'c' + j}>●</i>)}</div></div>
      {ev.fx === 'slide' && <label className="f">Distance (px)<input className="in" type="number" step="10" min="0" data-ev={i} data-evk="dist" defaultValue={+ev.dist || 0} /></label>}</div>}
    <div className="f3"><label className="f">Duration (s)<input className="in" type="number" step=".05" min=".05" data-ev={i} data-evk="dur" defaultValue={lib.r2(+ev.dur || .5)} /></label>
      <label className="f">Delay (s)<input className="in" type="number" step=".05" min="0" data-ev={i} data-evk="delay" defaultValue={lib.r2(+ev.delay || 0)} /></label>
      <label className="f">Easing<select className="in" data-ev={i} data-evk="ease" defaultValue={ev.ease || 'out'}><Opts list={Object.entries(lib.EZN)} /></select></label></div></div>;
}
function AnimSec({ n, more }: { n: number; more?: ReactNode }) {
  if (n > 1) {
    const R = lib.rootsOf(lib.sels()), cnt = R.reduce((a: number, e: El) => a + (e.events || []).length, 0);
    return <Sec id="an" title="Animation"><p className="evnone">{`Events belong to one layer. Select a single layer to edit its events.${cnt ? ` The selection has ${cnt} event${cnt > 1 ? 's' : ''}.` : ''}`}</p>
      <button className="btn evadd" data-cmd="evaddall">+ Fade in when scene starts (all selected)</button>
      <button className="btn evadd" data-cmd="evaddallend">+ Fade out when scene ends (all selected)</button>{!!cnt && <button className="btn evadd" data-cmd="unanim">Remove all events</button>}</Sec>;
  }
  const e = lib.byId(lib.S.sel), L: El[] = e.events || [];
  return <Sec id="an" title="Animation" meta={L.length ? String(L.length) : ''} act={<button className="sadd" data-cmd="evadd" title="Add event" aria-label="Add event">+</button>}>
    {L.length ? L.map((ev, i) => <EvCard key={i} e={e} ev={ev} i={i} />) : <p className="evnone">No events yet. Add one to play a transition when the scene starts or ends, or when this layer&apos;s data changes.</p>}
    <button className="btn evadd" data-cmd="evadd">+ Add event</button>
    {L.some(ev => ev.on === 'end') ? null : <button className="btn evadd" data-cmd="evaddend">+ Fade out when scene ends</button>}{more && <div className="loopx">{more}</div>}</Sec>;
}
function InsBody() {
  const { S, IC } = lib, ss: string[] = lib.sels(), t = lib.tnow();
  if (!ss.length) {
    const p = lib.page();
    return <div className="docp"><div className="dr"><span className="dl">Scene</span><input className="in" data-pg="name" defaultValue={p.name} aria-label="Scene name" /></div><div className="dr"><span className="dl">Size</span><button className="btn dsz" data-cmd="canvas" title="Document setup">{`${S.cw} × ${S.ch}`}</button></div></div>;
  }
  if (ss.length > 1) {
    const all: El[] = ss.map(id => lib.byId(id)), roots = lib.rootsOf(ss), b = lib.unionBox(roots), same = (k: string) => all.every((x: El) => x[k] === all[0][k]) ? all[0][k] : '';
    const op = same('op');
    return <><div className="ihd"><Kic k="group" /><b style={{ flex: 1, fontSize: '13px' }}>{`${ss.length} layers selected`}</b></div>
      <Sec id="tf" title="Transform"><div className="f2"><Numi k="m.X" l="X" v={b.x} /><Numi k="m.Y" l="Y" v={b.y} /></div><div className="f2"><Numi k="m.W" l="W" v={b.w} o={{ min: 1 }} /><Numi k="m.H" l="H" v={b.h} o={{ min: 1 }} /></div>
        <div className="f2"><Numi k="m.R" l="↻" v={same('rot')} o={{ ph: 'Mixed', suf: '°', tip: 'Rotate' }} /><Numi k="m.O" l="◐" v={op === '' ? '' : op * 100} o={{ min: 0, max: 100, ph: 'Mixed', suf: '%', tip: 'Opacity' }} /></div></Sec>
      <AnimSec n={roots.length} /></>;
  }
  const e = lib.byId(S.sel), an = lib.hasAnim(e), pos = an ? lib.aval(e, 'pos', t) : [0, 0], X = e.x + pos[0], Y = e.y + pos[1];
  const R = (+e.rot || 0) + (an ? lib.aval(e, 'ro', t) : 0), SC = (e.sx ?? 1) * (an ? lib.aval(e, 'sc', t) : 1) * 100, OP = e.op * (an ? lib.aval(e, 'op', t) : 1) * 100;
  const opF = <Numi k="O" l="◐" v={OP} o={{ min: 0, max: 100, suf: '%', tip: 'Opacity' }} />;
  const box = ['group', 'model'].includes(e.kind), fillRow = !box && !(e.kind !== 'text' && e.kind !== 'progress' && e.media !== 'solid');
  const hasPick = fillRow || (!box && e.sw > 0) || e.sh;
  const fit = e.fit || (e.keep ? 'contain' : 'fill');
  return <>
    <div className="ihd"><Kic k={kindOf(e)} /><input className="in nmin" data-k="name" defaultValue={e.name} aria-label="Layer name" /><button className="itg" data-cmd="vis" aria-pressed={String(e.vis) as 'true'} title={e.vis ? 'Hide' : 'Show'} {...svg(e.vis ? IC.eye : IC.eyeOff)} /><button className="itg" data-cmd="lock" aria-pressed={String(e.lock) as 'true'} title={e.lock ? 'Unlock' : 'Lock'} {...svg(e.lock ? IC.lock : IC.unlock)} /></div>
    <Sec id="tf" title="Transform"><div className="f2"><Numi k="X" l="X" v={X} /><Numi k="Y" l="Y" v={Y} /></div>
      <div className="f2l"><Numi k="W" l="W" v={e.w} o={{ min: 1 }} /><Numi k="H" l="H" v={e.h} o={{ min: 1 }} /><button className={'sbtn' + (S.lockWH ? ' on' : '')} data-cmd="lockwh" title="Keep proportions" aria-pressed={!!S.lockWH} {...svg(IC.link)} /></div>
      <div className="f2"><Numi k="R" l="↻" v={R} o={{ suf: '°', tip: 'Rotate' }} /><Numi k="S" l="⤢" v={SC} o={{ min: 1, suf: '%', tip: 'Scale' }} /></div></Sec>
    <Sec id="ap" title="Appearance">
      <div className="f2">{opF}{box ? <span /> : <Numi k="sw" l="Stroke" v={e.sw || 0} o={{ min: 0, suf: 'px' }} />}</div>
      {fillRow && <ColorRow e={e} k="color" lab={e.kind === 'text' ? 'Color' : 'Fill'} />}
      {!box && e.sw > 0 && <ColorRow e={e} k="scol" lab="Stroke" />}
      <label className="ck"><input type="checkbox" data-k="sh" defaultChecked={!!e.sh} />Drop shadow</label>
      {e.sh && <div className="subx"><ColorRow e={e} k="shc" lab="" /><div className="f2"><Numi k="shb" l="Blur" v={e.shb ?? 12} o={{ min: 0, suf: 'px' }} /><Numi k="shy" l="Y" v={e.shy ?? 4} o={{ suf: 'px', tip: 'Distance Y' }} /></div></div>}
      {hasPick && <CpInline />}
    </Sec>
    {e.kind === 'text' && <Sec id="tx" title="Character"><label className="f">Text<textarea className="in" data-k="text" defaultValue={e.text} /></label>
      <div className="f2"><label className="f">Font<select className="in" data-k="font" defaultValue={e.font || '(Default)'}><Opts list={lib.FONTS2.map((f: string) => [f, f === '(Default)' ? 'Barlow Condensed (default)' : f])} /></select></label>
        <label className="f">Weight<select className="in" data-k="fw" defaultValue={String(e.fw ?? 700)}><Opts list={lib.WEIGHTS.map(([v, l]: [number, string]) => [String(v), l])} /></select></label></div>
      <div className="f2"><Num k="size" l="Size" v={e.size} o={{ min: 1 }} /><Num k="ls" l="Tracking" v={e.ls || 0} o={{ step: .5 }} /></div>
      <Seg cmd="talign" list={[['left', 'Left'], ['center', 'Center'], ['right', 'Right']]} cur={e.align || 'center'} />
      <label className="ck"><input type="checkbox" data-k="up" defaultChecked={!!e.up} />All caps</label>
      <label className="f">Installed font<input className="in" data-k="fontCustom" defaultValue={e.fontCustom || ''} placeholder="Font name" spellCheck={false} /></label>
      {e.fontFile ? <><p className="lv">Font file: <b>{e.fontFile}</b>{e.fontOk === false ? ' (could not be read)' : ''}</p><button className="btn" data-cmd="rmfont">Remove font file</button></> : <button className="btn" data-cmd="upfont">Load font file…</button>}</Sec>}
    {['panel', 'image', 'video'].includes(e.kind) && e.media !== 'solid' && <Sec id="md" title={e.media === 'video' ? 'Video' : 'Image'}>
      <button className="btn" data-cmd="upload">{`${e.src ? 'Replace' : 'Choose'} ${e.media === 'video' ? 'video' : 'image'}…`}</button>
      <label className="f">File<input className="in" data-k="asset" defaultValue={e.asset} placeholder={e.binds.some((b: Bind) => b.target === 'Asset') ? 'From data' : 'No file'} spellCheck={false} /></label>
      <div className="f">Scaling<Seg cmd="fit" list={[['contain', 'Fit'], ['cover', 'Fill']]} cur={fit} /></div>
      {e.media === 'video' && <label className="ck"><input type="checkbox" data-k="loop" defaultChecked={!!e.loop} />Loop (muted)</label>}</Sec>}
    {e.kind === 'progress' && <Sec id="pb" title="Bar"><label className="f">{`Fill when no data: ${Math.round(e.ufill * 100)}%`}<input type="range" min="0" max="100" data-k="ufill" data-pct="" defaultValue={Math.round(e.ufill * 100)} /></label></Sec>}
    <Sec id="db" title="Data" act={<button className="sadd" data-cmd="addb" title="Add data" aria-label="Add data">+</button>}>{e.binds.length ? e.binds.map((b: Bind, i: number) => <BindCard key={i} e={e} b={b} i={i} />) : null}</Sec>
    <AnimSec n={1} more={<div className="f2"><label className="ck"><input type="checkbox" data-k="pulse" defaultChecked={!!e.pulse} />Pulse</label>{e.pulse ? <Num k="pc" l="Cycle (s)" v={e.pc} o={{ step: .05, min: .05 }} /> : <span />}</div>} />
  </>;
}
export function Properties() {
  const g = useGen('ins');
  return <div id="ins">{!!g && <Fragment key={g}><InsBody /></Fragment>}</div>;
}

// ---------- preview bar (Preview mode) ----------
export function PvPage() {
  const g = useGen('pv'), ref = useRef<HTMLSelectElement>(null);
  useLayoutEffect(() => { if (g && ref.current) ref.current.value = lib.S.cur; }, [g]);
  return <select id="pvPage" aria-label="Scene" ref={ref}>{!!g && <Fragment key={g}>{lib.S.pages.map((p: El) => <option key={p.id} value={p.id}>{p.name}</option>)}</Fragment>}</select>;
}
export function PvSrc() {
  const g = useGen('pill'), p = pill();
  return <span className="dsrc pvsrc"><span className={'dot' + (g && !p.live ? ' idle' : '')} id="pvDot" /><span id="pvTxt">{p.txt}</span></span>;
}
export function PvPlay() {
  const g = useGen('play'), T = lib.T;
  if (!g) return <button className="ib playb" id="pvPlay" title="Play animation (Space)" aria-label="Play animation" />;
  return <button className="ib playb" id="pvPlay" title={T.play ? 'Stop (Space)' : 'Play animation (Space)'} aria-label="Play animation" aria-pressed={!!T.play} {...ic(T.play ? 'pause' : 'play', 15)} />;
}
