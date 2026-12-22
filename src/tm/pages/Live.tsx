// Match Controller (SYSTEM-DOC 4.5): "Create game" until a game is live, then the controller with its
// Preview / Output monitors, scene buttons, transition and clean output settings, and the Live data tab.
// It was setupView, PAGES.live, ctlView, coChip and dataView. Transitions, the clean output window, the
// keyboard keys and the once-a-second clock stay in legacy.js (runTx, goAir, clearAir, openCleanOutput …).
import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { S, lib, useS, type Live as LiveState } from '../store';
import {
  go, render, toast, ser, score, team, nextN, openSeries, startGame, openImportScenes, refreshScenes, mmss,
  endReady, openEnd, DET_SCENES, DET_SCENE_IDS, SCENE_TX, CO_BG, DISPLAYS, coLive, coWhere, openCleanOutput, closeCleanOutput, OBS_URL, ONAIR_ON, detState, detQuiet, txOf, txFor, setTxScene,
  clearAir, goAir, runTx, snapBans, snapWinner, slotName, sideOf, mockSnap, ROLES, roleL, takeFrame, parkFrame, setTestData,
} from '../legacy.js';
import { niceDate } from '../util';
import { TX_DIRS, TX_SHAPES, SIDE_KINDS, LUMA_PATTERNS, ANIM_IN, ANIM_OUT, drawLuma, playInOut, sideFill, sideLen, txHasLength, type TxOpts } from '../../shared/transitions';

const txName = (o: Partial<TxOpts>) => (SIDE_KINDS.find(x => x[0] === (o.kind === 'swipe' ? 'slide' : o.kind)) || (SCENE_TX as string[][]).find(x => x[0] === o.kind) || SIDE_KINDS[0])[1];
const sideLabel = (o: Partial<TxOpts>) => txName(o) + (txHasLength(o.kind || '') ? ` ${o.ms} ms` : o.kind === 'stinger' ? ` · cut ${o.cut} ms` : '');
/** In and Out of one scene setting, and the order: `In Fade 400 ms · Out Slide 300 ms · Out, then In` */
const txLabel = (o: TxOpts) => `In ${sideLabel(o)} · Out ${sideLabel(sideFill(o.out))} · ${o.outFirst ? 'Out, then In' : 'Together'}`;
import { Hc, Ini, Itm, SyncInput } from '../ui';

type L = LiveState & Record<string, any>;

/** An element whose first child is the scene's preview iframe. legacy.js owns the iframe (takeFrame / parkFrame),
 *  so it is reused, still loaded, when the same scene shows up again in the same kind of place. */
function FrameHost({ tag: Tag = 'div', page, title, thumb, className, style, children }: { tag?: 'div' | 'span'; page: string; title: string; thumb?: boolean; className: string; style?: CSSProperties; children?: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => { const f = takeFrame(ref.current!, page, title, thumb); return () => parkFrame(f); }, [page]);
  return <Tag ref={ref as never} className={className} style={style}>{children}</Tag>;
}

/* ------------------------------------------------------------------ Create game */
function SetupView() {
  const st = S.setup as { sid: string | null; swap: boolean; all: string[]; scenes: string[] }, list = openSeries();
  const s = st.sid ? ser(st.sid) : undefined;
  const n = s ? nextN(s.id) : 1; let aBlue = n % 2 === 1; if (st.swap) aBlue = !aBlue;
  const blue = s ? (aBlue ? s.a : s.b) : '', red = s ? (aBlue ? s.b : s.a) : '', auto = s && (S.autosaves as Record<string, L>)[s.id + '#' + n];
  const [sa, sb] = s ? score(s) : [0, 0], wins = s ? Math.ceil(s.bo / 2) : 0;
  const sideCard = (tag: string, sd: 'blue' | 'red') => { const w = tag === s!.a ? sa : sb;
    return <div className={`cg-side ${sd}`}><Ini tag={tag} size={52} /><span className="cg-sn"><span className="cg-lab">{sd === 'blue' ? 'Blue side' : 'Red side'}</span><b>{tag}</b><span className="sub">{team(tag)?.name || tag}</span></span><span className="cg-w" title="Wins in this match">{w}<small>{w === 1 ? 'win' : 'wins'}</small></span></div>; };
  const toggleScene = (nm: string) => { const on = st.scenes.includes(nm); st.scenes = on ? st.scenes.filter(x => x !== nm) : st.all.filter(x => x === nm || st.scenes.includes(x)); render(); };
  return <>
    <h2>Create game</h2>
    {list.length ? <div className="cg-wrap">
      <div className="cg-list"><div className="cg-lh"><span className="stn">1</span>Choose the match</div>
        {list.map(x => { const [a, b] = score(x); return <button key={x.id} className={`cg-m ${x.id === st.sid ? 'on' : ''}`} data-sid={x.id} onClick={() => { st.sid = x.id; st.swap = false; render(); }}><span className="row" style={{ gap: 6, flexWrap: 'nowrap' }}><Ini tag={x.a} size={26} /><b>{x.a}</b><span className="sub">vs</span><b>{x.b}</b><Ini tag={x.b} size={26} /></span><span className="sub">{`${a || b ? `${a}–${b} · ` : ''}Game ${nextN(x.id)} · BO${x.bo}`}</span></button>; })}
        <button className="btn txt" style={{ marginTop: 6 }} onClick={() => go('newmatch')}>+ New match</button></div>
      {s ? <div className="box cg">
        {auto ? <div className="banner" style={{ margin: '0 0 18px' }}>{`This game has an autosave at ${mmss(auto.sec)}.`}<span className="sp" /><button className="btn pri sm" id="sRestore" onClick={() => startGame(true)}>Restore</button><button className="btn ghost sm" id="sFresh" onClick={() => { delete (S.autosaves as Record<string, L>)[s.id + '#' + n]; render(); }}>Start fresh</button></div> : null}
        <div className="cg-k">{`Game ${n} `}<span className="sub">{`· BO${s.bo} · first to ${wins} wins${s.date ? ' · ' + niceDate(s.date) : ''}`}</span></div>
        <div className="cg-lh" style={{ marginBottom: 8 }}><span className="stn">2</span>Check the sides</div><div className="cg-vs">{sideCard(blue, 'blue')}<button className="cg-swap" id="sSwap" title="Swap sides" aria-label="Swap sides" onClick={() => { st.swap = !st.swap; render(); }}>⇄<small>Swap</small></button>{sideCard(red, 'red')}</div>
        <div className="cg-row" style={{ flexDirection: 'column', gap: 10 }}>
          <div className="row" style={{ justifyContent: 'space-between', width: '100%', flexWrap: 'wrap', gap: '6px 12px' }}><span className="cg-rl" style={{ width: 'auto' }}><span className="stn">3</span>{st.all.length ? <>{'Scenes '}<span style={{ fontWeight: 600, textTransform: 'none', letterSpacing: 0 }}>{`· ${st.scenes.length} of ${st.all.length} selected`}</span></> : 'Scenes'}</span>
            {st.all.length ? <span className="ovlink" title="Scenes come from this Overlay Studio project and update when you open this page">Overlay project <b>{S.tour!.ovFrom as string}</b><button className="btn txt" id="sImport" onClick={openImportScenes}>Change</button><button className="xbtn" id="sRefresh" title="Get the latest scenes" aria-label="Get the latest scenes" onClick={() => refreshScenes(true)}>↻</button></span>
              : <button className="btn pri sm" id="sImport" onClick={openImportScenes}>Import from Overlay Studio</button>}</div>
          {st.all.length ? <><div className="scards">{st.all.map(nm => { const on = st.scenes.includes(nm); return <button key={nm} className={`scard ${on ? 'on' : ''}`} data-sc={nm} aria-pressed={on} onClick={() => toggleScene(nm)}><FrameHost tag="span" className="scard-t" page={nm} title={nm} thumb><i>{on ? '✓' : ''}</i></FrameHost><b>{nm}</b></button>; })}</div>
            <p className="sub" style={{ margin: 0, fontSize: 12 }}>Click a scene to turn it on or off for this game.</p></>
            : <div className="sc-empty"><b>No scenes yet</b><span className="sub">1 Design and save scenes in Overlay Studio  ·  2 Import them here  ·  3 Pick the ones for this game</span></div>}
        </div>
        <button className="btn pri lg cg-go" id="sStart" disabled={!st.scenes.length} onClick={() => startGame(false)}>{`Create game ${n}`}</button>
      </div> : <div className="box cg empty"><p className="sub">Choose a match on the left.</p></div>}
    </div> : <div className="box empty" style={{ maxWidth: 520 }}><b>No matches waiting</b><p className="sub">Every match is finished. Create a match to set up its first game.</p><button className="btn pri" onClick={() => go('newmatch')}>+ New match</button></div>}
  </>;
}

/* ------------------------------------------------------------------ Controller tab */
function CleanOutputChip({ L }: { L: L }) {
  const c = S.cout;
  const run = () => { if (coLive()) { closeCleanOutput(); toast('Clean output stopped – OBS gets nothing'); } else if (openCleanOutput()) toast(`Clean output started · ${coWhere()}`); render(); };
  return <span className="cowrap"><button className={`cochip ${c.on ? 'on' : 'off'}`} id="coOpen" aria-expanded={!!L.coOpen} aria-haspopup="dialog" onClick={() => { L.coOpen = !L.coOpen; L.txOpen = false; render(); }}><i />{`${c.on ? `Clean output · ${coWhere()}` : 'Clean output off'} ▾`}</button>
    {L.coOpen ? <div className="copop" role="dialog" aria-label="Clean output">
      <div className="co-h"><b>Clean output</b><span className={`co-st ${c.on ? 'on' : ''}`}>{c.on ? 'Running' : 'Not running'}</span></div>
      <p className="sub co-p">The window with only the scene, for OBS to capture (Window Capture).</p>
      <div className="txr"><span className="txl">Show as</span><div className="seg"><button data-com="window" className={c.mode === 'window' ? 'on' : ''} onClick={() => { c.mode = 'window'; render(); }}>In a window</button><button data-com="full" className={c.mode === 'full' ? 'on' : ''} onClick={() => { c.mode = 'full'; render(); }}>Full screen</button></div></div>
      {c.mode === 'full' ? <div className="txr"><span className="txl">Monitor</span><select className="field" id="coDisp" value={c.display} onChange={e => { c.display = +e.target.value; render(); }}>{(DISPLAYS as string[]).map((d, i) => <option key={i} value={i}>{d}</option>)}</select></div> : null}
      {ONAIR_ON ? <div className="co-obs">
        <div className="txr"><span className="txl">OBS URL</span><input className="field sm" id="coUrl" readOnly value={OBS_URL()} onFocus={e => e.currentTarget.select()} aria-label="OBS Browser Source URL" />
          <button className="btn ghost sm" id="coCopy" onClick={() => navigator.clipboard.writeText(OBS_URL()).then(() => toast('OBS URL copied'), () => toast('Could not copy – select the URL and copy it'))}>Copy</button></div>
        <p className="sub co-p">{`Or add this URL to OBS as a Browser Source (${c.w} × ${c.h}). It follows Output here, has a see-through background and can stay in OBS.`}</p>
      </div> : null}
      <div className="co-f"><span className="sub">{`${c.w + ' × ' + c.h} · ${(CO_BG as string[][]).find(b => b[0] === c.bg)![1]} background · `}<button className="btn txt" id="coSet" onClick={() => { L.coOpen = false; go('settings'); }}>Change</button></span>
        <button className={`btn ${c.on ? 'ghost' : 'pri'} sm`} id="coRun" onClick={run}>{c.on ? 'Stop' : 'Start clean output'}</button></div>
    </div> : null}</span>;
}

/** one monitor: the scene leaving (during a transition) under the scene coming in */
function Monitor({ L, which }: { L: L; which: 'pv' | 'pgm' }) {
  const pv = which === 'pv', page: string | null = pv ? L.preview : L.program, tx = pv ? L.pvTx : L.tx, air = !pv && L.stream && page;
  const oldKey = tx && tx.from ? (tx.from === page ? 'old:' : 'lay:') + tx.from : null;
  return <div className={pv ? 'scr pv' : `scr pgm ${air ? 'air' : ''}`}><span key="ml" className="ml">{pv ? 'PREVIEW' : air ? 'OUTPUT · ON AIR' : 'OUTPUT'}</span>
    {oldKey ? <FrameHost key={oldKey} className="lay old" page={tx.from} title="Leaving" /> : null}
    {page ? <FrameHost key={'lay:' + page} className="lay new" page={page} title={pv ? 'Preview' : 'Output'} style={tx && !tx.started ? { opacity: 0 } : undefined} /> : null}
    {page ? <span key="name" className="name">{page}</span> : <div key="none" className="none">{pv ? 'Pick a scene' : 'Nothing on air'}</div>}
    <div key="blk" className="blk" />{!pv && L.stinging ? <div key="stinger" className="stinger" /> : null}</div>;
}

/** the settings of one side (In or Out) of a transition, as in OBS's transition Properties */
function TxProps({ C, set, side }: { C: TxOpts; set: (k: string, v: unknown) => void; side: 'in' | 'out' }) {
  return <>
    {C.kind === 'slide' || C.kind === 'swipe' ? <DirRow C={C} set={set} /> : null}
    {C.kind === 'wipe' ? <div className="txr"><span className="txl">Shape</span><span className="dir4">{(TX_SHAPES as string[][]).map(([d, a, t]) => <button key={d} data-shape={d} className={C.shape === d ? 'on' : ''} title={t} aria-label={t} onClick={() => set('shape', d)}>{a}</button>)}</span></div> : null}
    {C.kind === 'luma' ? <><div className="txr"><span className="txl">Pattern</span><select className="field txluma" id="txLuma" value={C.luma} aria-label="Luma wipe pattern" onChange={e => set('luma', e.target.value)}>{LUMA_PATTERNS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <LumaThumb name={C.luma || 'linear-h'} invert={!!C.invert} /></div>
      <div className="txr"><span className="txl">Invert</span><div className="seg">{([[false, 'Dark first'], [true, 'Bright first']] as [boolean, string][]).map(([v, l]) => <button key={String(v)} data-invert={v ? 'on' : 'off'} className={!!C.invert === v ? 'on' : ''} title={v ? 'Bright parts of the pattern come in first (OBS "Invert")' : 'Dark parts of the pattern come in first'} onClick={() => set('invert', v)}>{l}</button>)}</div></div></> : null}
    {C.kind === 'wipe' || C.kind === 'luma' ? <div className="txr"><span className="txl">Softness</span><SyncInput className="field ms" id="txSoft" value={C.soft ?? 20} aria-label="Edge softness, 0 to 100" onCommit={e => set('soft', Math.min(100, Math.max(0, +e.target.value || 0)))} /> <span className="sub">0–100</span></div> : null}
    {C.kind === 'fadeblack' ? <><div className="txr"><span className="txl">Colour</span><input type="color" className="txcol" id="txColor" value={C.color} aria-label="Colour" onChange={e => set('color', e.target.value)} /><span className="sub">{String(C.color).toUpperCase()}</span></div>
      <p className="sub">{side === 'out' ? 'The screen fades to this colour; it stays until the next scene comes in.' : 'The screen starts at this colour, which fades away.'}</p></> : null}
    {C.kind === 'stinger' ? <><div className="txr"><span className="txl">Video</span><button className="btn txt" id="stFile" title="Choose the stinger video" onClick={() => { S.stingerFile = S.stingerFile === 'stinger_nrel.webm' ? 'stinger_logo.mp4' : 'stinger_nrel.webm'; render(); toast('Stinger chosen – remembered for next time'); }}>{`📁 ${S.stingerFile}`}</button></div>
      <div className="txr"><span className="txl">Cut at</span><SyncInput className="field ms" id="stCut" value={C.cut ?? 600} onCommit={e => set('cut', +e.target.value || 0)} /> <span className="sub">ms</span></div></> : null}
    {C.kind === 'cut' || C.kind === 'fade' ? <p className="sub">{C.kind === 'cut' ? 'Cut has no settings of its own.' : 'Fade has no settings besides Duration.'}</p> : null}
  </>;
}

const AN_MS = 450;   // the preview's stand-in for a scene's own animation
/** Scene animation: when the scene's own animation (Overlay Studio › Animation) plays against this side's transition, and an offset */
function AnimRow({ D, set, side }: { D: TxOpts; set: (k: string, v: unknown) => void; side: 'in' | 'out' }) {
  const opts = side === 'in' ? ANIM_IN : ANIM_OUT, mode = D.anim || 'with', off = Number(D.animMs) || 0, len = sideLen(D), st = (mode === 'after' ? len : 0) + off;
  const step = (d: number) => set('animMs', Math.max(-5000, Math.min(5000, off + d)));
  const when = mode === 'instead' ? (side === 'in' ? 'A scene with its own animation comes in with that alone, without the transition.' : 'A scene with its own exit goes out with that alone, without the transition.')
    : side === 'in' ? `The scene's animation starts ${st > 0 ? `${st} ms after the transition starts` : st < 0 ? `${-st} ms before the transition` : 'with the transition'}; the transition takes ${len} ms.`
    : mode === 'before' ? `The transition (${len} ms) starts ${off === 0 ? 'when' : off > 0 ? `${off} ms after` : `${-off} ms before`} the scene's exit ends.`
    : `The transition (${len} ms) starts ${off === 0 ? 'with' : off > 0 ? `${off} ms after` : `${-off} ms before`} the scene's exit.`;
  return <><div className="txr"><span className="txl">Scene animation</span><select className="field" id="dlgAnim" value={mode} title={opts.find(o => o[0] === mode)?.[2]} aria-label="Scene animation" onChange={e => set('anim', e.target.value)}>{opts.map(([k, l, t]) => <option key={k} value={k} title={t}>{l}</option>)}</select></div>
    {mode === 'instead' ? null : <div className="txr"><span className="txl">Offset</span><span className="spin"><SyncInput className="spin-in" id="dlgAnimMs" value={off} aria-label={side === 'in' ? 'Offset of the scene animation in ms' : 'Offset of the transition in ms'} onCommit={e => set('animMs', Math.max(-5000, Math.min(5000, Math.round(+e.target.value || 0))))} /><span className="spin-u">ms</span>
      <span className="spin-b"><button id="dlgAnimUp" title="50 ms later" aria-label="50 ms later" onClick={() => step(50)}>▲</button><button id="dlgAnimDn" title="50 ms earlier" aria-label="50 ms earlier" onClick={() => step(-50)}>▼</button></span></span>
      <span className="sub">{side === 'in' ? '+ later, − earlier' : '+ transition later, − earlier'}</span></div>}
    <p className="sub txan-n" id="dlgAnimNote">{when}</p></>;
}

/** OBS-style "Properties for …" dialog: a preview of the take (scene A goes out, B comes in), the settings, Defaults / Preview transition / Cancel / OK.
 *  Changes are kept in a draft and only saved with OK */
function TxDialog({ L, F, forSc, put }: { L: L; F: TxOpts; forSc: string | null; put: (sd: 'in' | 'out', o: Partial<TxOpts>) => void }) {
  const dlg = L.txDlg as { side: 'in' | 'out'; draft: TxOpts }, side = dlg.side, D = dlg.draft;
  const stage = useRef<HTMLDivElement>(null), a = useRef<HTMLDivElement>(null), b = useRef<HTMLDivElement>(null), blk = useRef<HTMLDivElement>(null), run = useRef(0), onB = useRef(false);
  const set = (k: string, v: unknown) => { dlg.draft = { ...D, [k]: v }; render(); };
  const close = () => { run.current++; L.txDlg = null; render(); };
  /** plays from the letter on screen to the other one (A → B, then B → A, …), so it never jumps back to A first */
  const preview = async (wait = 0) => { const my = ++run.current, K = blk.current!;
    const oldL = onB.current ? b.current! : a.current!, newL = onB.current ? a.current! : b.current!; onB.current = !onB.current;
    [oldL, newL, K].forEach(el => { el.getAnimations().forEach(x => x.cancel()); el.style.cssText = ''; });
    oldL.style.zIndex = '1'; newL.style.zIndex = '2'; newL.style.opacity = '0'; K.style.opacity = '0';
    const tx: TxOpts = side === 'in' ? { ...F, ...D, out: F.out } : { ...F, out: D };
    if (wait) { await new Promise(r => setTimeout(r, wait)); if (run.current !== my) return; }
    // the bar under each letter stands for the scene's own animation (Overlay Studio events): it goes out / comes in at the time Scene animation sets
    const barO = oldL.querySelector<HTMLElement>('.txpv-an')!, barN = newL.querySelector<HTMLElement>('.txpv-an')!;
    [barO, barN].forEach(x => x.getAnimations().forEach(a => a.cancel()));
    barN.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 1, fill: 'forwards' });
    await playInOut(tx, { stage: stage.current!, oldL, newL, blk: K, alive: () => run.current === my,
      hideOld: () => { barO.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(60%)', opacity: 0 }], { duration: AN_MS, easing: 'cubic-bezier(.55,0,1,.45)', fill: 'forwards' }); return Promise.resolve(AN_MS); },
      showNew: (delay: number) => { barN.getAnimations().forEach(a => a.cancel()); barN.animate([{ transform: 'translateY(60%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: AN_MS, delay, easing: 'cubic-bezier(0,.55,.45,1)', fill: 'both' }); return Promise.resolve(AN_MS); } }); };
  const first = useRef(true);
  useEffect(() => { preview(first.current ? 350 : 0); first.current = false; }, [JSON.stringify(D)]);   // plays again after each change, like OBS
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } }; addEventListener('keydown', k, true); return () => removeEventListener('keydown', k, true); }, []);
  const name = `${side === 'in' ? 'In' : 'Out'}: ${txName(D)}`;
  return <div className="txdlg-scrim" onMouseDown={e => { if (e.target === e.currentTarget) close(); }}>
    <div className="txdlg" role="dialog" aria-modal="true" aria-label={`Properties for ${name}`}>
      <div className="txdlg-h">{`Properties for '${name}'`}<span className="sub">{forSc ? `${forSc} only` : 'All scenes'}</span></div>
      <div className="txpv" ref={stage}><div className="txpv-l a" ref={a}>A<i className="txpv-an" /></div><div className="txpv-l b" ref={b}>B<i className="txpv-an" /></div><div className="txpv-k" ref={blk} /></div>
      <p className="sub txpv-n">{side === 'in' ? 'The next letter comes in with these settings (the one on screen goes out with its Out).' : 'The letter on screen goes out with these settings (the next comes in with its In).'}{` ${F.outFirst ? 'Out, then In' : 'Together'}.`}</p>
      <div className="txdlg-b"><div className="txr"><span className="txl">Style</span><select className="field" id="dlgKind" value={D.kind === 'swipe' ? 'slide' : D.kind} onChange={e => set('kind', e.target.value)}>{SIDE_KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
        <div className="txr"><span className="txl">Duration</span>{txHasLength(D.kind)
              ? <span className="spin"><SyncInput className="spin-in" id="dlgMs" value={D.ms ?? 400} aria-label={`Length in ms`} onCommit={e => set('ms', Math.max(50, Math.min(10000, +e.target.value || 0)))} /><span className="spin-u">ms</span>
                  <span className="spin-b"><button id="dlgMsUp" title="50 ms longer" aria-label="50 ms longer" onClick={() => set('ms', Math.min(10000, (D.ms ?? 400) + 50))}>▲</button><button id="dlgMsDn" title="50 ms shorter" aria-label="50 ms shorter" onClick={() => set('ms', Math.max(50, (D.ms ?? 400) - 50))}>▼</button></span></span>
              : <span className="sub">{D.kind === 'stinger' ? `Video length · cut at ${D.cut} ms` : 'None'}</span>}</div>
        <AnimRow D={D} set={set} side={side} />
        <TxProps C={D} set={set} side={side} /></div>
      <div className="txdlg-f"><button className="btn ghost" id="dlgDefaults" onClick={() => { dlg.draft = sideFill({ kind: D.kind }); render(); }}>Defaults</button>
        <button className="btn ghost" id="dlgPreview" onClick={() => preview()}>Preview transition</button><span className="sp" />
        <button className="btn ghost" id="dlgCancel" onClick={close}>Cancel</button>
        <button className="btn pri" id="dlgOk" onClick={() => { put(side, D); close(); }}>OK</button></div>
    </div></div>;
}

function DirRow({ C, set }: { C: TxOpts; set: (k: string, v: unknown) => void }) {
  return <div className="txr"><span className="txl">Direction</span><span className="dir4">{(TX_DIRS as string[][]).map(([d, a]) => <button key={d} data-dir={d} className={C.dir === d ? 'on' : ''} title={`Move ${d}`} aria-label={`Move ${d}`} onClick={() => set('dir', d)}>{a}</button>)}</span></div>;
}

/** small picture of a luma wipe pattern: dark parts come in first */
function LumaThumb({ name, invert }: { name: string; invert: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { if (ref.current) drawLuma(ref.current, name, invert); }, [name, invert]);
  return <canvas ref={ref} className="lumath" title="Dark parts come in first" aria-hidden="true" />;
}

function CtlView({ L }: { L: L }) {
  const pv: string | null = L.preview, pg: string | null = L.program, scTx = S.txScenes as Record<string, TxOpts>;
  // Transition popover edits "All scenes" (the default) or the Preview scene's own transition (OBS "Transition override")
  const forSc = L.txFor === 'scene' && pv ? pv : null, ov = forSc ? scTx[forSc] : null, F: TxOpts = forSc ? txFor(L, forSc) : txOf(L);
  // each scene has an In (how it comes in) and an Out (how it goes out); the dock edits one side at a time
  const side: 'in' | 'out' = L.txSide === 'out' ? 'out' : 'in', C: TxOpts = side === 'in' ? F : sideFill(F.out);
  const setTop = (k: string, v: unknown) => {
    if (forSc) return setTxScene(forSc, { ...ov, [k]: v });
    if (k === 'kind') L.trans = v; else if (k === 'ms') L.ms = v; else if (k === 'dir') L.dir = v; else if (k === 'cut') L.stingCut = v; else L.txs = { ...(L.txs || {}), [k]: v };
    render(); };
  const set = (k: string, v: unknown) => {
    if (side === 'in') return setTop(k, v);
    if (forSc) return setTxScene(forSc, { ...ov, out: { ...(ov?.out || {}), [k]: v } });
    L.txs = { ...(L.txs || {}), out: { ...(L.txs?.out || {}), [k]: v } }; render(); };
  /** writes a whole side at once (OK in Properties) */
  const putSide = (sd: 'in' | 'out', o: Partial<TxOpts>) => { const { kind, ms, dir, cut, color, shape, soft, luma, invert, anim, animMs } = o, v = { kind, ms, dir, cut, color, shape, soft, luma, invert, anim, animMs };
    if (sd === 'out') { if (forSc) setTxScene(forSc, { ...ov, out: v }); else { L.txs = { ...(L.txs || {}), out: v }; render(); } return; }
    if (forSc) return setTxScene(forSc, { ...ov, ...v });
    L.trans = kind; L.ms = ms; L.dir = dir; L.stingCut = cut; L.txs = { ...(L.txs || {}), color, shape, soft, luma, invert, anim, animMs }; render(); };
  const openProps = () => { L.coOpen = false; L.txDlg = { side, draft: { ...C } }; render(); };
  const own = () => { const { kind, ms, dir, cut, color, point, swipeIn, shape, soft, luma, invert, outFirst, out, anim, animMs } = txOf(L); setTxScene(forSc!, { kind, ms, dir, cut, color, point, swipeIn, shape, soft, luma, invert, outFirst, out, anim, animMs }); };
  const ds: string = detState(L), lost = ds === 'lost', live = L.stream && pv === pg;
  const stepNote = ds === 'wait' ? '' : lost ? 'Waiting for data' : 'Detecting now';
  const pick = (p: string) => { if (p === L.preview && !L.pvTx) return;
    L.pvTx = { ...txFor(L, p), out: L.preview ? txFor(L, L.preview).out : undefined, from: L.preview, to: p }; L.preview = p;
    render(); requestAnimationFrame(() => runTx(L, 'pv')); };
  const out = (act: string) => { if (act === 'clear') return clearAir(L); if (!L.preview) return;
    if (!coLive()) { S.cout.mode = 'full'; if (openCleanOutput()) toast(`Clean output opened full screen · Display ${S.cout.display + 1}`); }
    L.stream = true; goAir(L, L.preview); render(); };
  return <div className="ctl">
    <div className="ctl-l"><div className="box detbar">
      <div className="dhead"><h3>Detection</h3></div>
      <div className="dsteps">{(DET_SCENES as string[]).map((d, i) => { const cur = L.detScene === i, done = i < L.detScene;
        return <div key={i} className={`dstep ${cur ? 'cur' : ''} ${done ? 'done' : ''}`} data-det={i} aria-current={cur ? 'step' : undefined}><span className="dn">{done ? '✓' : i + 1}</span><span className="dl">{d}{cur && stepNote ? <small>{stepNote}</small> : null}</span></div>; })}</div>
      <div className="dact">
        <span className={`dstat ${ds}`} id="detSt" role="status"><span className={`dot ${ds === 'live' ? 'on' : lost ? 'lost' : ''}`} />{ds === 'live' ? 'Detecting' : lost ? `No data for ${detQuiet(L)} s` : 'Waiting for Detection Studio'}</span></div>
    </div>
    </div>
    <div className="box obs">
      <div className="mon obs-mon">
        <Monitor L={L} which="pv" />
        <span className="monarrow" aria-hidden="true">→</span>
        <Monitor L={L} which="pgm" />
      </div>
      <div className="docks">
        <section className="dock dk-sc" aria-label="Scenes"><h4>Scenes</h4>
          <ul className="sclist" role="listbox" aria-label="Scenes">{(L.scenes as string[]).map((p, i) => <li key={p}><button className={`sci ${p === pg && L.stream ? 'air' : ''} ${p === pv ? 'pv' : ''}`} data-pg={p} role="option" aria-selected={p === pv} title={`${p}${i < 9 ? ' · key ' + (i + 1) : ''} · double-click to put on air`} onClick={() => pick(p)} onDoubleClick={() => { pick(p); out('out'); }}>
            <kbd>{i < 9 ? i + 1 : ''}</kbd><span className="sci-n">{p}</span>{scTx[p] ? <span className="pg-tx" title={`Own transition: ${txLabel(txFor(L, p))}`}>{`${txName(scTx[p])} / ${txName(sideFill(scTx[p].out))}`}</span> : null}
            {p === pg && L.stream ? <em className="air">On air</em> : p === pv ? <em>Preview</em> : null}</button></li>)}</ul>
        </section>
        <section className="dock dk-tx" aria-label="Scene transitions"><h4>Scene transitions</h4>
          <div className="seg dk-for">
            <button data-txfor="all" className={forSc ? '' : 'on'} title="The In and Out every scene uses, unless it has its own" onClick={() => { L.txFor = 'all'; render(); }}>All scenes</button>
            <button data-txfor="scene" className={forSc ? 'on' : ''} disabled={!pv} title={pv ? `${pv}'s own In and Out (OBS Transition override)` : 'Pick a scene first'} onClick={() => { L.txFor = 'scene'; render(); }}>{pv ? `${pv} only` : 'This scene only'}</button></div>
          {forSc && !ov ? <div className="dk-use"><span className="sub">{`Uses All scenes (${txLabel(txOf(L))}).`}</span><button className="btn line sm" id="txOwn" onClick={own}>{`Give ${forSc} its own`}</button></div> : <>
          <div className="dk-row"><span className="txl">Order</span><div className="seg dk-ord" role="radiogroup" aria-label="Order">{([[true, 'Out, then In', 'The scene on air goes out completely (its Out and its "when scene ends" events), then this one comes in'], [false, 'Together', 'The scene on air goes out while this one comes in']] as [boolean, string, string][]).map(([v, l, t]) => <button key={String(v)} data-order={v ? 'out' : 'together'} className={!!F.outFirst === v ? 'on' : ''} title={t} onClick={() => setTop('outFirst', v)}>{l}</button>)}</div></div>
          <div className="dk-box">
            <div className="dk-side" role="tablist" aria-label="In or Out">{([['in', 'In', 'How the scene comes in'], ['out', 'Out', 'How the scene goes out when the next one is put on air']] as [string, string, string][]).map(([k, l, t]) => <button key={k} role="tab" aria-selected={side === k} data-side={k} className={side === k ? 'on' : ''} title={t} onClick={() => { L.txSide = k; L.txOpen = false; render(); }}>{`${l} · ${txName(k === 'in' ? F : sideFill(F.out))}`}</button>)}</div>
            <div className="dk-row"><select className="field" id="txKind" value={C.kind === 'swipe' ? 'slide' : C.kind} aria-label={side === 'in' ? 'In transition' : 'Out transition'} onChange={e => set('kind', e.target.value)}>{SIDE_KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
            <button className="btn ghost sm" id="txPropsBtn" title={`${side === 'in' ? 'In' : 'Out'} properties`} onClick={openProps}>Properties</button></div>
          </div>
          <div className="dk-sum sub">{txLabel(F)}</div>
          {forSc ? <button className="btn ghost sm" id="txDefault" title={`${forSc} goes back to the All scenes In and Out`} onClick={() => setTxScene(forSc, null)}>Use All scenes</button> : null}</>}
        </section>
        <section className="dock dk-ctl" aria-label="Controls"><h4>Controls</h4>
          <button className={`outbtn dk-out ${live ? 'live' : ''}`} id="outBtn" data-act={live ? 'clear' : 'out'} disabled={!pv} title={live ? 'Take the scene off air' : 'Put the preview on air with the transition'} onClick={e => out(e.currentTarget.dataset.act!)}>{live
            ? <><span className="ob-k"><i />On air</span><span className="ob-clr">Clear <kbd>Esc</kbd></span></>
            : <><span className="ob-k">Output ▶</span><span className="ob-n">{txName(pv ? txFor(L, pv) : txOf(L))}</span><kbd>Space</kbd></>}</button>
          <CleanOutputChip L={L} />
        </section>
      </div>
    </div>
    {L.txDlg ? <TxDialog L={L} F={F} forSc={forSc} put={putSide} /> : null}
  </div>;
}

/* ------------------------------------------------------------------ Live data tab */
interface SnapPlayer { hero?: string; name?: string; kda?: { kills?: number; deaths?: number; assists?: number }; gold?: number; alive?: boolean; respawn_timer?: number | null; items?: (string | { name: string })[]; is_active?: boolean; pick_state?: string }
function DataView({ L }: { L: L }) {
  if (!L.snap) L.snap = mockSnap(L);
  const s = L.snap, ts = s?.team_summary || {};
  const sceneName = (DET_SCENES as string[])[(DET_SCENE_IDS as string[]).indexOf(s.scene)] || s.scene || '–';
  const acting = (s.draft?.active_players || []).map((x: string) => slotName(x, L)).join(', ') || '–';
  const dur = s.duration_seconds != null ? mmss(Math.round(s.duration_seconds)) : '–';
  const rows = (sd: 'blue' | 'red') => { const t = team(L[sd]), arr: SnapPlayer[] = sideOf(sd);
    return (ROLES as string[]).map((r, i) => { const p = arr[i] || {}, k = p.kda || {}, its = (p.items || []).filter(Boolean).map(x => (x as { name: string }).name || (x as string));
      return <tr key={r}><td className="sub">{roleL(r)}</td><td><b>{t?.members[i]?.ign || p.name || '–'}</b></td>
        <td>{p.hero ? <span className="row" style={{ gap: 6, flexWrap: 'nowrap' }}><Hc name={p.hero} cls="sm" />{p.hero}</span> : p.is_active ? <span className="tag live">picking</span> : <span className="sub">{p.pick_state && p.pick_state !== 'empty' ? p.pick_state : '—'}</span>}</td>
        <td className="n">{`${k.kills ?? 0}/${k.deaths ?? 0}/${k.assists ?? 0}`}</td><td className="n">{`${((p.gold || 0) / 1000).toFixed(1)}k`}</td>
        <td>{p.alive === false ? <span className="dead">{p.respawn_timer ? p.respawn_timer + 's' : 'dead'}</span> : p.hero ? 'alive' : <span className="sub">—</span>}</td><td><span className="chips">{its.map((x, j) => <Itm key={j} n={x} />)}</span></td></tr>; }); };
  return <>
    <div className="strip">
      <div className="stat"><small>Scene</small><b style={{ fontSize: 15 }}>{sceneName}</b></div>
      <div className="stat"><small>Phase</small><b style={{ fontSize: 15 }}>{s.phase || '–'}</b></div>
      <div className="stat"><small>Game clock</small><b>{dur}</b></div>
      <div className="stat"><small>Draft action</small><b style={{ fontSize: 15 }}>{s.draft?.action && s.draft.action !== 'unknown' ? s.draft.action : '–'}</b></div>
      <div className="stat"><small>Draft timer</small><b>{s.draft?.seconds_remaining != null ? s.draft.seconds_remaining + 's' : '–'}</b></div>
      <div className="stat"><small>Acting</small><b style={{ fontSize: 15 }}>{acting}</b></div>
      <div className="stat"><small>Winner (MVP badge)</small><b style={{ fontSize: 15 }}>{snapWinner(s, L) || '–'}</b></div>
    </div>
    <div className="vsbar"><div><div className="tblue" style={{ fontWeight: 800 }}>{L.blue}</div><span className="sub">{`gold ${((ts.blue?.gold || 0) / 1000).toFixed(1)}k`}</span></div>
      <div className="row" style={{ gap: 16 }}><span className="k tblue">{ts.blue?.kills ?? 0}</span><span className="sub">kills</span><span className="k tred">{ts.red?.kills ?? 0}</span></div>
      <div style={{ textAlign: 'right' }}><div className="tred" style={{ fontWeight: 800 }}>{L.red}</div><span className="sub">{`gold ${((ts.red?.gold || 0) / 1000).toFixed(1)}k`}</span></div></div>
    <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(480px,1fr))' }}>
      {(['blue', 'red'] as const).map(sd => { const bans: string[] = snapBans(s, sd); return <div key={sd} className="box"><div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}><h3 className={sd === 'blue' ? 'tblue' : 'tred'} style={{ margin: 0 }}>{`${sd} · ${L[sd]}`}</h3><span className="row" style={{ gap: 4 }}><span className="sub">Bans</span>{[0, 1, 2, 3].map(i => <Hc key={i} name={bans[i] || ''} cls="sm ban" />)}</span></div>
        <table><tbody><tr><th /><th>Player</th><th>Hero</th><th className="n">K/D/A</th><th className="n">Gold</th><th>Status</th><th>Items</th></tr>{rows(sd)}</tbody></table></div>; })}
    </div>
    <p className="sub" style={{ marginTop: 10 }}>{`Read from Detection Studio · ${s.match_id || ''} · updated ${(s.timestamp || '').slice(11, 19)}`}</p>
  </>;
}

/* ------------------------------------------------------------------ the page */
export function LivePage() {
  useS();
  const L = S.live as L | null;
  if (!L) return <SetupView />;
  const s = ser(L.sid)!, ago = (L.tick || 0) - L.saved, tour = S.tour!;
  const ovMismatch = S.ovOpen !== tour.ovProfile, detMismatch = S.detOpen !== tour.detProfile, onAir = L.stream && L.program;
  return <>
    <div className="ctl-top">
      <div><div className="ttl"><span className="tblue">{L.blue}</span> <span className="sub">vs</span> <span className="tred">{L.red}</span></div>
        <div className="ctl-st">{`Game ${L.n} · BO${s.bo} · ${niceDate(s.date)}`}<i>·</i><b id="gClock" style={{ fontVariantNumeric: 'tabular-nums' }}>{mmss(L.sec)}</b><i>·</i>
          {detState(L) === 'lost' ? <><span className="dot lost" /><b style={{ color: '#ff8f8f' }}>{`No data for ${detQuiet(L)} s`}</b></> : <><span className={`dot ${detState(L) === 'live' ? 'on' : ''}`} />{detState(L) === 'live' ? 'Detecting' : 'Waiting for detection'}</>}
          <button className={`btn ${S.testData ? 'pri' : 'ghost'} sm`} id="testData" aria-pressed={S.testData}
            aria-disabled={detState(L) === 'live' ? 'true' : undefined}
            title={detState(L) === 'live' ? 'Detection is sending the real game' : S.testData ? 'Stop sending the made-up game' : 'Send a made-up game to the scenes, the clean output and OBS until detection connects'}
            onClick={() => { if (detState(L) === 'live') return; setTestData(!S.testData); toast(S.testData ? 'Test data on air – the output shows a made-up game' : 'Test data stopped'); }}>{S.testData ? 'Stop test data' : 'Test data'}</button><i>·</i>
          <span id="asChip" title="A copy is saved every 10 s">{`Autosaved ${L.tick ? ago + 's ago' : '–'}`}</span></div></div>
      <div className="sp" />
      <span className={`airst ${onAir ? 'on' : ''}`} role="status"><i />{onAir ? <>On air · <b>{L.program}</b></> : 'Nothing on air'}</span>
      <button className="btn ghost" id="endSave" aria-disabled={endReady(L) ? undefined : 'true'} title={endReady(L) ? undefined : 'Detection has not seen the Summary screen yet'} onClick={() => endReady(L) ? openEnd() : lib.confirmBox('End & save before the Summary screen?', 'Detection has not seen the Summary screen yet, so the winner is not filled in for you. Only go on if the game has ended.', 'End & save', openEnd)}>End &amp; save</button>
    </div>
    {S.testData ? <div className="banner warnb" id="testBanner" role="status"><b>Test data is on air.</b> The output shows a made-up game (heroes, kills, gold, items) until detection connects or you stop it.
      <button className="btn pri sm" onClick={() => { setTestData(false); toast('Test data stopped'); }}>Stop test data</button></div> : null}
    {detMismatch || ovMismatch ? <div className="banner warnb">
      {detMismatch ? <>Detection has <b>{S.detOpen}</b> open, this tournament uses <b>{tour.detProfile as string}</b>.<button className="btn pri sm" id="swDet" onClick={() => { S.detOpen = tour.detProfile as string; render(); toast('Detection switched profile'); }}>Switch</button></> : null}
      {ovMismatch ? <>Overlay Studio has <b>{S.ovOpen}</b> open, this tournament uses <b>{tour.ovProfile as string}</b>.<button className="btn pri sm" id="swOv" onClick={() => { S.ovOpen = tour.ovProfile as string; render(); toast('Overlay Studio switched profile'); }}>Switch</button></> : null}</div> : null}
    <div className="tabs"><button className={`tab ${L.tab === 'ctl' ? 'on' : ''}`} data-tab="ctl" onClick={() => { L.tab = 'ctl'; render(); }}>Controller</button><button className={`tab ${L.tab === 'data' ? 'on' : ''}`} data-tab="data" onClick={() => { L.tab = 'data'; render(); }}>Live data</button></div>
    <div id="ctlBody">{L.tab === 'ctl' ? <CtlView L={L} /> : <DataView L={L} />}</div>
  </>;
}

