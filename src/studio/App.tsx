// Overlay Studio frame (SYSTEM-DOC section 12): the <body> markup of studio.html.
// The panels are React components (panels.tsx); the canvas (#stage, #ovl, rulers) is still drawn by legacy.js.
import { DataPill, DocTxt, LayCount, LayerButtons, LayerTree, OptsBar, Properties, PvPage, PvPlay, PvSrc, SaveBtn, SceneTabs, Tools } from './panels';

export function App() {
  return <>
    <div className="app">
     <header className="top">
      <span className="brand" title="Overlay Studio"><i>Ov</i><span id="tourTxt" /></span>
      <nav className="menu" aria-label="Menu"><button className="btn ghost" data-tm="file" aria-haspopup="menu">File</button><button className="btn ghost" data-tm="edit" aria-haspopup="menu">Edit</button><button className="btn ghost" data-tm="help" aria-haspopup="menu">Help</button></nav>
      <DocTxt />
      <span className="sp" />
      <DataPill />
      <button className="btn" id="pvBtn" title="Preview (Tab)">Preview</button>
      <SaveBtn />
     </header>
     <div className="bar2"><Tools /><OptsBar /></div>
     <main className="main" id="main">
      <aside className="side left dock" id="layCol">
       <div className="lpw" id="leftCol"><div className="lay">
        <div className="ph ptabs" role="tablist"><button role="tab" data-lp="layers" aria-selected="true">Layers</button><LayCount /></div>
        <input className="lsearch" id="laySearch" placeholder="Search" aria-label="Search layers" spellCheck={false} />
        <LayerTree />
        <div className="dpanel" id="dpanel" />
        <LayerButtons />
       </div></div>
      </aside>
      <div className="rz v" data-rz="left" title="Drag to resize" role="separator" aria-orientation="vertical" />
      <section className="ctr">
       <SceneTabs />
       <div className="cvw" id="cvw"><div className="rcorner" /><canvas className="rul h" id="rulH" /><canvas className="rul v" id="rulV" />
        <div className="cv" id="cv"><div className="stage" id="stage" /><div className="ovl" id="ovl" /></div></div>
      </section>
      <div className="rz v" data-rz="right" title="Drag to resize" role="separator" aria-orientation="vertical" />
      <aside className="side right dock" id="rightCol">
       <div className="pane props"><div className="ph"><span>Properties</span></div><Properties /></div>
      </aside>
     </main>
    </div>
    <div className="pvbar" id="pvbar"><PvPage /><PvSrc /><PvPlay /><button className="btn pri" id="pvExit" title="Back to design (Tab or Esc)">Back to design</button></div>
    <div className="pop" id="tmenu" style={{ display: 'none' }} role="menu" />
    <input type="file" id="file" hidden />
    <div className="toast" id="toast" style={{ opacity: 0, pointerEvents: 'none' }} />
  </>;
}
