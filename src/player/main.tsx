/* Overlay player — the on-air side of the overlay designer. It draws pages exactly like the designer.
 *
 * Use it from the main system in either way:
 *
 * 1) URL (OBS browser source / iframe):
 *      player.html?layout=project/project.json&page=Bottom%20player%20cards&data=http://127.0.0.1:5600/api/snapshot&poll=250
 *      tour    tour id: reads tours/<id>/project.json (the same folder the studio saves to with ?tour=<id>)
 *      layout  layout file (default project/project.json, or the tour's project)
 *      page    page id or name to show (default: the first page)
 *      data    URL of the ROV Detect snapshot JSON to poll (optional)
 *      poll    poll interval in ms (default 250)
 *      bg      background colour, e.g. %2300FF00 (default transparent)
 *
 * 2) postMessage from the parent window (iframe):
 *      {type:'layout', layout:{...}}            load or replace the layout
 *      {type:'snapshot', snapshot:{...}}        new ROV Detect snapshot
 *      {type:'data', data:{'player.blue1.name':'...'}}   already-flat data from the main system (team names, score, player names…);
 *                                               kept on top of every new snapshot until the next 'data' message replaces it
 *      {type:'assets', heroes:{profiles:[…]}, items:{entries:[…]}}   hero and item picture library (Overlays Asset)
 *      {type:'show', page:'Bottom player cards', animate:true, delay?:ms, keep?:page, hold?:true}   delay = wait before the scene's own animation starts;
 *                                               keep = the scene before it: top layers that look the same in both stay still; hold = wait in the first frame until 'play'
 *      {type:'play'}                              start the animation of a scene shown with hold
 *      {type:'hide', stay?:true, keep?:page}      stay = play the exit but leave the last frame on screen (the host removes this player itself); keep = the scene after it
 *    The player answers {type:'overlay-player', event:'ready'|'shown'|'out'|'error', ...} ('shown' has ms = how long the scene's own animation plays; 'out' has ms = how long its exit plays) to the parent;
 *    'out' (after hide) carries ms: how long the scene's exit plays (0 = none): its "when scene ends" events, or, without any, its intro backwards.
 */
import { useLayoutEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { OverlayRenderer, type OverlayLayout } from '../shared/renderer.js';

type PlayerMsg =
  | { type: 'layout'; layout: OverlayLayout }
  | { type: 'snapshot'; snapshot: unknown }
  | { type: 'data'; data: Record<string, unknown> }
  | { type: 'assets'; heroes?: unknown; items?: unknown }
  | { type: 'show'; page: string; animate?: boolean; delay?: number; keep?: string; hold?: boolean }
  | { type: 'play' }
  | { type: 'hide'; stay?: boolean; keep?: string };

function Player() {
  const host = useRef<HTMLDivElement>(null);
  // layout effect inside flushSync: the message listener is ready before the page's load event, as the parent sends its layout on load
  useLayoutEffect(() => {
    const q = new URLSearchParams(location.search);
    const P = OverlayRenderer.createPlayer(host.current!);
    const tell = (msg: Record<string, unknown>) => { try { if (parent !== window) parent.postMessage({ type: 'overlay-player', ...msg }, '*'); } catch { /* parent gone */ } };
    if (q.get('bg')) document.body.style.background = q.get('bg')!;
    let want = q.get('page') || undefined, alive = true, timer = 0;

    // data = the latest snapshot, with the main system's own data on top (a snapshot alone would wipe it every poll)
    let snapD: Record<string, unknown> = {}, extra: Record<string, unknown> = {}, assets: { heroes?: unknown; items?: unknown } | null = null;
    const apply = () => P.setData({ ...snapD, ...extra });
    const setLayout = (l: OverlayLayout) => { P.setLayout(l); if (assets) { OverlayRenderer.setAssets(assets.heroes, assets.items); apply(); } };
    async function loadLayout(url: string) {
      try { const r = await fetch(url, { cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status); setLayout(await r.json()); P.show(want || P.pages()[0]?.id, { animate: true }); }
      catch (e) { tell({ event: 'error', error: 'Layout: ' + (e as Error).message }); }
    }
    let last = '';
    async function pollData(url: string, ms: number) {
      try { const r = await fetch(url, { cache: 'no-store' }); if (r.ok) { const txt = await r.text(); if (txt !== last) { last = txt; snapD = OverlayRenderer.fromSnapshot(JSON.parse(txt)); apply(); } } }
      catch { /* keep the last good frame */ }
      if (alive) timer = window.setTimeout(() => pollData(url, ms), ms);
    }

    const onMsg = (ev: MessageEvent) => {
      const m = ev.data as PlayerMsg; if (!m || typeof m !== 'object') return;
      try {
        if (m.type === 'layout') { setLayout(m.layout); if (want) P.show(want, { animate: false }); }
        else if (m.type === 'snapshot') { snapD = OverlayRenderer.fromSnapshot(m.snapshot); apply(); }
        else if (m.type === 'data') { extra = m.data && typeof m.data === 'object' ? m.data : {}; apply(); }
        else if (m.type === 'assets') { assets = { heroes: m.heroes, items: m.items }; OverlayRenderer.setAssets(m.heroes, m.items); apply(); }
        else if (m.type === 'show') { want = m.page; const ok = P.show(m.page, { animate: m.animate !== false, delay: m.delay, keep: m.keep, hold: m.hold }); tell({ event: ok ? 'shown' : 'error', page: m.page, ms: ok ? P.inMs || 0 : 0, error: ok ? undefined : 'No such page' }); }
        else if (m.type === 'play') P.play();
        else if (m.type === 'hide') { P.hide({ stay: !!m.stay, keep: m.keep }); tell({ event: 'out', ms: P.outMs || 0, shared: P.kept || 0 }); }
      } catch (e) { tell({ event: 'error', error: (e as Error).message }); }
    };
    addEventListener('message', onMsg);

    const tour = q.get('tour');
    if (q.get('layout') !== 'none') loadLayout(q.get('layout') || (tour ? 'tours/' + encodeURIComponent(tour) + '/project.json' : 'project/project.json'));
    if (q.get('data')) pollData(q.get('data')!, Math.max(100, +(q.get('poll') || 0) || 250));
    tell({ event: 'ready', version: OverlayRenderer.VERSION });
    return () => { alive = false; clearTimeout(timer); removeEventListener('message', onMsg); };
  }, []);
  return <div id="host" ref={host} />;
}

flushSync(() => createRoot(document.getElementById('root')!).render(<Player />));
