// Clean output window ("NREL Engine – Clean output") that OBS captures. The Match Controller opens it and sends
// {type:'cfg'}, {type:'take'} and {type:'clear'} messages; each take is a player.html iframe layer with a transition.
// {type:'data'} and {type:'assets'} (tournament data, picture library) are passed on to every layer, now and on each new take.
// output.html?remote=1 (OBS Browser Source): the same messages come from server.js (api/onair/stream) instead of the opener,
// so the URL can stay in OBS; the server replays what is on air when OBS connects.
import { useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import './styles.css';

type Layer = HTMLDivElement & { ready: Promise<void>; page: string };
type TakeMsg = { type: 'take'; src: string; page: string; kind: string; ms?: number; dir?: string; cut?: number };
type FeedMsg = { type: 'data'; data: Record<string, unknown> } | { type: 'assets'; heroes?: unknown; items?: unknown };
type OutMsg = { type: 'cfg'; w?: number; h?: number; layout?: unknown; bg?: string } | TakeMsg | { type: 'clear' } | FeedMsg;

const TX_V: Record<string, [number, number]> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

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
      const ms = Math.max(120, +(m.ms || 0) || 400), ease = 'cubic-bezier(.4,0,.2,1)';
      const end = () => { if (old) old.remove(); nl.style.opacity = '1'; nl.getAnimations().forEach(a => a.cancel()); blk.style.opacity = '0'; };
      const show = () => { nl.style.opacity = '1'; };
      const k = old ? m.kind : (m.kind === 'cut' ? 'cut' : 'fade');
      if (k === 'cut') { show(); end(); return; }
      if (k === 'fade') { nl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: ease, fill: 'forwards' }); setTimeout(end, ms + 20); return; }
      if (k === 'fadeblack') { const h = ms / 2; blk.animate([{ opacity: 0 }, { opacity: 1 }], { duration: h, easing: 'ease-in', fill: 'forwards' });
        setTimeout(() => { show(); if (old) old.style.visibility = 'hidden'; blk.animate([{ opacity: 1 }, { opacity: 0 }], { duration: h, easing: 'ease-out', fill: 'forwards' }); setTimeout(end, h + 20); }, h); return; }
      if (k === 'slide') { const [x, y] = TX_V[m.dir || ''] || TX_V.left, e2 = 'cubic-bezier(.77,0,.18,1)'; show();
        nl.animate([{ transform: `translate(${-x * 100}%,${-y * 100}%)` }, { transform: 'none' }], { duration: ms, easing: e2 });
        if (old) old.animate([{ transform: 'none', filter: 'brightness(1)' }, { transform: `translate(${x * 35}%,${y * 35}%)`, filter: 'brightness(.35)' }], { duration: ms, easing: e2, fill: 'forwards' });
        setTimeout(end, ms + 20); return; }
      if (k === 'stinger') { const total = 1000, cut = Math.min(Math.max(+(m.cut || 0) || 600, 200), 900);
        const st = document.createElement('div'); st.className = 'stg'; st.innerHTML = '<i></i><i></i><i></i>'; stage.appendChild(st);
        [...st.children].forEach((b, i) => b.animate([{ transform: 'translateX(-130%) skewX(-18deg)' }, { transform: 'translateX(-4%) skewX(-18deg)', offset: cut / total }, { transform: 'translateX(-4%) skewX(-18deg)', offset: Math.min(.95, cut / total + .08) }, { transform: 'translateX(130%) skewX(-18deg)' }], { duration: total, delay: i * 45, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'both' }));
        setTimeout(() => { show(); if (old) old.style.visibility = 'hidden'; }, cut + 45);
        setTimeout(() => { st.remove(); end(); }, total + 140); return; }
      show(); end();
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
