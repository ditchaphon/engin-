// The Tournament Manager shell: sidebar, header, live bar, modal layer and toast (SYSTEM-DOC section 3).
// It was the <body> markup of index.html plus the shell part of render().
import { useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import { S, lib, useS } from './store';
import { PARENT } from './util';
import { Mark } from './icons';
import { REACT_PAGES, isReactPage } from './pages';

function Nav({ go, on, icon, label }: { go: string; on: string; icon: ReactNode; label: string }) {
  return <button className={'nav' + (on === go ? ' on' : '')} data-go={go} onClick={() => lib.go(go, null)}>{icon}<span>{label}</span></button>;
}

export function App() {
  useS();
  const [navOpen, setNavOpen] = useState(false);   // small screens: the sidebar is a drawer opened by the menu button
  useEffect(() => {
    if (!navOpen) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setNavOpen(false); };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  }, [navOpen]);

  const home = !S.tour, L = S.live;
  const on = PARENT[S.page] || S.page;
  const want = home ? 'tours' : S.page, page = isReactPage(want) ? want : 'match', rp = REACT_PAGES[page]!;   // an unknown page shows Match, as before
  const pageKey = 'react:' + page;   // each page gets fresh #page and #hdAct elements
  const sideClick = (e: MouseEvent) => { if ((e.target as Element).closest('.nav, .logo')) setNavOpen(false); };

  return <>
    <div className={'app' + (home ? ' home' : '') + (navOpen ? ' navopen' : '')} id="app">
      <aside className="side" onClick={sideClick}>
        <button className="logo" id="logo" title="All tournaments" onClick={() => lib.allTours()}><Mark className="mk" /><span className="lt"><b>NREL</b><b>ENGINE</b></span></button>
        <div className="tourOnly">
          <button className="nav small alltours" id="allTours" onClick={() => lib.allTours()}><span aria-hidden="true">‹</span><span>All tournaments</span></button>
          <div className="grp">TOURNAMENT</div>
          <Nav go="dashboard" on={on} label="Dashboard" icon={<svg viewBox="0 0 16 16" fill="currentColor"><path d="M1 1h6v6H1zM9 1h6v6H9zM1 9h6v6H1zM9 9h6v6H9z" /></svg>} />
          <Nav go="match" on={on} label="Match" icon={<svg viewBox="0 0 16 16" fill="currentColor"><path d="M2 2h12v12H2zm3 3v6h6V5z" /></svg>} />
          <Nav go="teams" on={on} label="Teams" icon={<svg viewBox="0 0 16 16" fill="currentColor"><circle cx="5" cy="5" r="2.5" /><circle cx="11" cy="5" r="2.5" /><path d="M0 14c0-3 2-5 5-5s5 2 5 5zm9 0c0-2-.6-3.6-1.7-4.6A5 5 0 0 1 16 14z" /></svg>} />
          <div className="grp">GAME</div>
          <button className={'nav' + (on === 'live' ? ' on' : '') + (L ? ' livenav' : '')} data-go="live" id="navLive" onClick={() => lib.go('live', null)}>
            {L ? <span className="dot" /> : null}
            <svg viewBox="0 0 16 16" fill="currentColor" style={L ? { display: 'none' } : undefined}><path d="M1 4h14v9H1zm4 2v5l5-2.5z" /></svg>
            <span>{L ? `${L.blue} vs ${L.red} · G${L.n}` : 'Match Controller'}</span>
          </button>
          <div className="grp">ASSETS</div>
          <Nav go="detasset" on={on} label="Detection Asset" icon={<svg viewBox="0 0 16 16" fill="currentColor"><path d="M2 2h5v5H2zm7 0h5v5H9zM2 9h5v5H2zm7 0h5v5H9z" opacity=".6" /><circle cx="11.5" cy="11.5" r="2.5" /></svg>} />
          <Nav go="ovasset" on={on} label="Overlays Asset" icon={<svg viewBox="0 0 16 16" fill="currentColor"><path d="M1 2h14v12H1zm2 2v6l3-3 3 3 2-2 2 2V4z" /></svg>} />
          <div className="grp">STUDIO <em>opens separately</em></div>
          <button className="nav ext" id="openOv" onClick={() => lib.openOverlay()}><svg viewBox="0 0 16 16" fill="currentColor"><path d="M1 3h14v10H1zm2 2v6h10V5zm1 4h5v1H4z" /></svg><span>Overlay Studio</span><b>↗</b></button>
          <button className="nav ext" id="openDet" onClick={() => lib.needDetect(() => lib.toast('Detection Studio opens in its own window'))}><svg viewBox="0 0 16 16" fill="currentColor"><path d="M8 3C4 3 1 8 1 8s3 5 7 5 7-5 7-5-3-5-7-5zm0 8a3 3 0 1 1 0-6 3 3 0 0 1 0 6z" /></svg><span>Detection Studio</span><b>↗</b></button>
        </div>
        <div className="sp" />
        <div className="tourOnly"><Nav go="settings" on={on} label="Settings" icon={<svg viewBox="0 0 16 16" fill="currentColor"><path d="M7 0h2l.4 2.1 1.5.6 1.8-1.2 1.4 1.4-1.2 1.8.6 1.5L16 7v2l-2.1.4-.6 1.5 1.2 1.8-1.4 1.4-1.8-1.2-1.5.6L9 16H7l-.4-2.1-1.5-.6-1.8 1.2-1.4-1.4 1.2-1.8-.6-1.5L0 9V7l2.1-.4.6-1.5-1.2-1.8 1.4-1.4 1.8 1.2 1.5-.6zm1 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" /></svg>} /></div>
      </aside>
      <div className="sidescrim" id="sideScrim" onClick={() => setNavOpen(false)} />
      <main>
        <header className="hd">
          <button className="logo hlogo" id="hLogo" title="NREL Engine" tabIndex={-1}><Mark className="mk" /><span className="lt"><b>NREL</b><b>ENGINE</b></span></button>
          <button className="menub" id="menuB" aria-label="Menu" aria-expanded={navOpen} onClick={() => setNavOpen(!navOpen)}>☰</button>
          <button className="back" id="back" aria-label="Back" style={PARENT[S.page] ? undefined : { display: 'none' }} onClick={() => lib.goBack()}>←</button>
          <h1 id="title">{home ? 'Tournament Manager' : S.tour!.name}</h1>
          <div className="sp" />
          {/* legacy pages may fill #hdAct themselves; a React page puts its Actions here */}
          <div className="hd-act" id="hdAct" key={pageKey}>{rp?.Actions ? <rp.Actions /> : null}</div>
          <div className={'livebar' + (L && S.page !== 'live' ? ' show' : '')} id="livebar">
            <span className="dot" style={{ background: '#fff' }} /><span id="lbTxt">{L ? `Live · ${L.blue} vs ${L.red} · Game ${L.n}` : ''}</span>
            {/* the game clock is written by tickClock() in legacy.js */}
            <span className="clk" id="lbClk" /><button id="lbGo" onClick={() => lib.go('live')}>Open controller</button>
          </div>
        </header>
        <section className="view" id="view"><div id="page" key={pageKey}>{rp ? <rp.Body /> : null}</div></section>
      </main>
    </div>
    {/* filled by modal() and toast() in legacy.js */}
    <div className="scrim" id="scrim" onClick={e => { if ((e.target as Element).id === 'scrim') lib.closeModal(); }}><div className="modal" id="modal" /></div>
    <div className="toast" id="toast" />
    <input type="file" id="filePick" accept="image/*" hidden />
  </>;
}
