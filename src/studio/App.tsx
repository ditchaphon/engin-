// Overlay Studio frame (SYSTEM-DOC section 12): the <body> markup of studio.html.
// The panels are React components (panels.tsx), and so are menus, dialogs, the colour picker and the selection
// overlay (overlays.tsx). #stage holds the scene drawn by the shared overlay renderer; the rulers are <canvas> drawings.
import { ColorPop, Dialogs, Menu, MenuBar, Overlay, TextEdit, Toast } from './overlays';
import { DataPill, TourPill, DocTxt, LayCount, LayerButtons, LayerTree, OptsBar, Properties, PvPage, PvPlay, PvSrc, SaveBtn, SceneTabs, Tools } from './panels';

export function App() {
  return <>
    <div className="app">
     <header className="top">
      <span className="brand" title="Overlay Studio"><i>Ov</i><span id="tourTxt" /></span>
      <MenuBar />
      <DocTxt />
      <span className="sp" />
      <TourPill />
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
        <div className="cv" id="cv"><div className="stage" id="stage" /><Overlay /><TextEdit /></div></div>
      </section>
      <div className="rz v" data-rz="right" title="Drag to resize" role="separator" aria-orientation="vertical" />
      <aside className="side right dock" id="rightCol">
       <div className="pane props"><div className="ph"><span>Properties</span></div><Properties /></div>
      </aside>
     </main>
    </div>
    <div className="pvbar" id="pvbar"><PvPage /><PvSrc /><PvPlay /><button className="btn pri" id="pvExit" title="Back to design (Tab or Esc)">Back to design</button></div>
    <Menu />
    <input type="file" id="file" hidden />
    <Toast />
    <Dialogs />
    <ColorPop />
  </>;
}
