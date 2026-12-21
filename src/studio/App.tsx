// Overlay Studio frame (SYSTEM-DOC section 12): the <body> markup of studio.html.
// The panels are still drawn by legacy.js into these elements; React does not change them after the first render.
export function App() {
  return <>
    <div className="app">
     <header className="top">
      <span className="brand" title="Overlay Studio"><i>Ov</i><span id="tourTxt" /></span>
      <nav className="menu" aria-label="Menu"><button className="btn ghost" data-tm="file" aria-haspopup="menu">File</button><button className="btn ghost" data-tm="edit" aria-haspopup="menu">Edit</button><button className="btn ghost" data-tm="help" aria-haspopup="menu">Help</button></nav>
      <span className="doc" id="docTxt" />
      <span className="sp" />
      <button className="dsrc" id="dataPill" aria-haspopup="menu" title="Preview data"><span className="dot" id="dataDot" /><span id="dataTxt">Sample data</span></button>
      <button className="btn" id="pvBtn" title="Preview (Tab)">Preview</button>
      <button className="btn" id="saveBtn" title="Save (Ctrl+S)">Save</button>
     </header>
     <div className="bar2"><div className="tools" id="tools" role="toolbar" aria-label="Tools" /><div className="opts" id="opts" /></div>
     <main className="main" id="main">
      <aside className="side left dock" id="layCol">
       <div className="lpw" id="leftCol"><div className="lay">
        <div className="ph ptabs" role="tablist"><button role="tab" data-lp="layers" aria-selected="true">Layers</button><em id="layCount" /></div>
        <input className="lsearch" id="laySearch" placeholder="Search" aria-label="Search layers" spellCheck={false} />
        <div className="tree" id="tree" role="tree" />
        <div className="dpanel" id="dpanel" />
        <div className="pf"><button className="ib" id="lGroup" title="New group (Ctrl+G)" /><button className="ib" id="lDup" title="Duplicate layer (Ctrl+J)" /><button className="ib" id="lDel" title="Delete layer" /></div>
       </div></div>
      </aside>
      <div className="rz v" data-rz="left" title="Drag to resize" role="separator" aria-orientation="vertical" />
      <section className="ctr">
       <div className="dtabbar"><div className="dtabs" id="pages" role="tablist" /><button className="ib" id="addPage" title="New scene" /><button id="copyPage" hidden /><button id="delPage" hidden /></div>
       <div className="cvw" id="cvw"><div className="rcorner" /><canvas className="rul h" id="rulH" /><canvas className="rul v" id="rulV" />
        <div className="cv" id="cv"><div className="stage" id="stage" /><div className="ovl" id="ovl" /></div></div>
      </section>
      <div className="rz v" data-rz="right" title="Drag to resize" role="separator" aria-orientation="vertical" />
      <aside className="side right dock" id="rightCol">
       <div className="pane props"><div className="ph"><span>Properties</span></div><div id="ins" /></div>
      </aside>
     </main>
    </div>
    <div className="pvbar" id="pvbar"><select id="pvPage" aria-label="Scene" /><span className="dsrc pvsrc"><span className="dot" id="pvDot" /><span id="pvTxt">Sample data</span></span><button className="ib playb" id="pvPlay" title="Play animation (Space)" aria-label="Play animation" /><button className="btn pri" id="pvExit" title="Back to design (Tab or Esc)">Back to design</button></div>
    <div className="pop" id="tmenu" style={{ display: 'none' }} role="menu" />
    <input type="file" id="file" hidden />
    <div className="toast" id="toast" style={{ opacity: 0, pointerEvents: 'none' }} />
  </>;
}
