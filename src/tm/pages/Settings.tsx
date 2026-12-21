// Settings: clean output look and the design-preview problem states (SYSTEM-DOC 4.8). It was PAGES.settings.
import { useEffect } from 'react';
import { S, useS } from '../store';
import { CO_BG, SIMS, coSend, coCfg, render, setSim, go, D } from '../legacy.js';
import { ChangeInput } from '../ui';

const SIZES = [[1920, 1080], [1280, 720], [2560, 1440]];

export function SettingsPage() {
  useS();
  const c = S.cout;
  useEffect(() => { coSend(coCfg()); });   // the open clean output window follows these settings
  const preset = SIZES.some(([w, h]) => c.w === w && c.h === h), custom = !!S.ui.coCustom || !preset;
  const num = (k: 'w' | 'h') => (e: { target: HTMLInputElement }) => { const v = Math.round(+e.target.value); if (v >= 320 && v <= 7680) c[k] = v; render(); };
  const simGo = (g: string) => { if (g === 'tours') { S.tour = null; return go('tours'); } if (g === 'teamdetail') return go('teamdetail', D().teams[0]?.tag); go(g); };
  return <>
    <h2>Settings</h2>
    <div className="box setbox"><h3>Output</h3><p className="sub" style={{ margin: '-4px 0 18px' }}>How the clean output looks to OBS. Start and stop it from the Match Controller.</p>
      <div className="setrow"><div className="setl"><b>Background</b><span className="sub">What OBS sees behind the scene</span></div>
        <div><div className="seg">{(CO_BG as string[][]).map(([k, l]) => <button key={k} data-cobg={k} className={c.bg === k ? 'on' : ''} onClick={() => { c.bg = k; render(); }}>{l}</button>)}</div>
          <p className="sub sethint">{(CO_BG as string[][]).find(b => b[0] === c.bg)![2]}</p></div></div>
      <div className="setrow"><div className="setl"><b>Canvas size</b><span className="sub">Match your OBS canvas</span></div>
        <div><div className="seg">{SIZES.map(([w, h]) => <button key={w} data-cosz={`${w}x${h}`} className={c.w === w && c.h === h && !S.ui.coCustom ? 'on' : ''} onClick={() => { S.ui.coCustom = false; c.w = w; c.h = h; render(); }}>{`${w} × ${h}`}</button>)}
          <button data-cosz="custom" className={preset && !S.ui.coCustom ? '' : 'on'} onClick={() => { S.ui.coCustom = true; render(); }}>Custom</button></div>
          {custom ? <div className="row" style={{ gap: 8, marginTop: 10 }}><ChangeInput key={'w' + c.w} className="field ms" id="coW" defaultValue={c.w} aria-label="Width" onCommit={num('w')} /> <span className="sub">×</span> <ChangeInput key={'h' + c.h} className="field ms" id="coH" defaultValue={c.h} aria-label="Height" onCommit={num('h')} /> <span className="sub">px</span></div> : null}
          {c.on ? <p className="sub sethint">The open clean output window updates right away.</p> : null}</div></div>
    </div>
    <div className="box setbox" style={{ marginTop: 16 }}><h3>Problem states <span className="tag" style={{ verticalAlign: 2 }}>Design preview</span></h3>
      <p className="sub" style={{ margin: '-4px 0 8px' }}>See how each screen looks when something goes wrong. The real app shows these only when the problem happens.</p>
      {(SIMS as string[][]).map(([k, t, d, pg]) => <div key={k} className="simrow"><div className="simt"><b>{t}</b><span className="sub">{d}</span></div>
        {S.sim[k] && pg ? <button className="btn txt simgo" data-simgo={pg} onClick={() => simGo(pg)}>Go to page ›</button> : null}
        <button className={`toggle ${S.sim[k] ? 'on' : ''}`} data-sim={k} role="switch" aria-checked={!!S.sim[k]} aria-label={t} onClick={() => { setSim(k, !S.sim[k]); render(); }} /></div>)}
    </div>
  </>;
}
