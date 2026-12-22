// Clean output window ("NREL Engine – Clean output") that OBS captures. The Match Controller opens it and sends
// {type:'cfg'}, {type:'take'} and {type:'clear'} messages; each take is a player.html iframe layer with a transition.
// {type:'data'} and {type:'assets'} (tournament data, picture library) are passed on to every layer, now and on each new take.
// output.html?remote=1 (OBS Browser Source): the same messages come from server.js (api/onair/stream) instead of the opener,
// so the URL can stay in OBS; the server replays what is on air when OBS connects.
import { useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import './styles.css';
import { playTx, type TxOpts } from '../shared/transitions';

type Layer = HTMLDivElement & { ready: Promise<void>; page: string };
type TakeMsg = TxOpts & { type: 'take'; src: string; page: string };
type FeedMsg = { type: 'data'; data: Record<string, unknown> } | { type: 'assets'; heroes?: unknown; items?: unknown };
type OutMsg = { type: 'cfg'; w?: number; h?: number; layout?: unknown; bg?: string } | TakeMsg | { type: 'clear' } | FeedMsg;


function Output() {
  const stageRef = useRef<HTMLDivElement>(null), blkRef = useRef<HTMLDivElement>(null);
  const remote = new URLSearchParams(location.search).has('remote');
  const [hintOff, setHintOff] = useState(remote);

  // layout effect inside flushSync: the message listener is ready before the page's load event, as the parent sends its layout on load
  useLayoutEffect(() => {
    const stage = stageRef.current!, blk = blkRef.current!;
    let W = 1920, H = 1080, layout: unknown = null, cur: Layer | null = null, busy: object | null = null;
    const feed: Partial<Record<FeedMsg['type'], FeedMsg>> = {};   // last data / assets, for layers that load later
    const sendFeed = (f: HTMLIFrameElement) => { for (const m of Object.values(feed)) { try { f.contentWindow!.postMessage(m, '*'); } catch { /* frame gone */ } } };

    const fit = () => { const k = Math.min(innerWidth / W, innerHeight / H);
      stage.style.width = W + 'px'; stage.style.height = H + 'px';
      stage.style.transform = `scale(${k}) translate(-50%,-50%)`; };

    function layer(src: string, page: string): Layer {
      const d = document.createElement('div') as Layer; d.className = 'lay'; d.style.opacity = '0';
      const f = document.createElement('iframe'); f.src = src; f.setAttribute('allowtransparency', 'true'); d.appendChild(f); stage.appendChild(d);
      d.ready = new Promise(res => { let done = false; const ok = () => { if (done) return; done = true; setTimeout(res, 200); };
        f.addEventListener('load', () => { sendFeed(f); if (layout) { try { f.contentWindow!.postMessage({ type: 'layout', layout }, '*'); f.contentWindow!.postMessage({ type: 'show', page, animate: false }, '*'); } catch { /* frame gone */ } } ok(); });
        setTimeout(ok, 2500); });
      d.page = page; return d;
    }

    async function take(m: TakeMsg) {
      const old = cur, nl = layer(m.src, m.page); cur = nl; const my = busy = {};
      await nl.ready; if (busy !== my) { nl.remove(); return; }
      const end = () => { if (old) old.remove(); nl.style.opacity = '1'; nl.getAnimations().forEach(a => a.cancel()); blk.style.opacity = '0'; };
      playTx({ ...m, kind: old ? m.kind : (m.kind === 'cut' ? 'cut' : 'fade') }, { stage, oldL: old, newL: nl, blk, alive: () => busy === my, done: end });
    }

    function clear() { busy = null; const o = cur; cur = null; if (!o) return;
      o.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }); setTimeout(() => o.remove(), 320); }

    const onMsg = (e: { data: unknown }) => { const m = (e.data || {}) as OutMsg;
      if (m.type === 'cfg') { W = m.w || 1920; H = m.h || 1080; layout = m.layout || null; document.body.className = remote ? 'transparent' : m.bg || 'black'; fit(); }   // OBS Browser Source keeps the alpha itself
      else if (m.type === 'take') take(m);
      else if (m.type === 'clear') clear();
      else if (m.type === 'data' || m.type === 'assets') { feed[m.type] = m; stage.querySelectorAll('iframe').forEach(sendFeed); } };

    const fs = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); else document.exitFullscreen(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'f' || e.key === 'F') fs(); };
    const onFs = () => setHintOff(!!document.fullscreenElement);
    let hideT = 0;
    const onMove = () => { if (remote || document.fullscreenElement) return; setHintOff(false); clearTimeout(hideT); hideT = window.setTimeout(() => setHintOff(true), 4000); };
    hideT = window.setTimeout(() => setHintOff(true), 6000);

    addEventListener('resize', fit); addEventListener('message', onMsg); addEventListener('keydown', onKey); addEventListener('dblclick', fs);
    addEventListener('mousemove', onMove); document.addEventListener('fullscreenchange', onFs);
    fit();
    const es = remote ? new EventSource('api/onair/stream') : null;   // reconnects by itself if server.js restarts
    if (es) { document.body.className = 'transparent'; clearTimeout(hideT); es.onmessage = ev => { try { onMsg({ data: JSON.parse(ev.data) }); } catch { /* bad message */ } }; }
    { const up = opener || (parent !== window ? parent : null); if (up) up.postMessage({ type: 'clean-output', event: 'ready' }, '*'); }
    return () => { es?.close(); removeEventListener('resize', fit); removeEventListener('message', onMsg); removeEventListener('keydown', onKey); removeEventListener('dblclick', fs);
      removeEventListener('mousemove', onMove); document.removeEventListener('fullscreenchange', onFs); clearTimeout(hideT); };
  }, []);

  return <>
    <div id="stage" ref={stageRef}><div className="blk" id="blk" ref={blkRef} /></div>
    <div id="hint" className={hintOff ? 'off' : ''}>Press <b>F</b> or double-click for full screen · this window is what OBS captures</div>
  </>;
}

flushSync(() => createRoot(document.getElementById('root')!).render(<Output />));
