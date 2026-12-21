// Create match (SYSTEM-DOC 4.3). It was PAGES.newmatch.
import { useState } from 'react';
import { useS, type Series } from '../store';
import { D, go, matchKey, setupGame, toast } from '../legacy.js';
import { niceDate } from '../util';
import { Ini, TeamOptions } from '../ui';

export function NewMatchPage() {
  useS();
  const tags: string[] = D().teams.filter((t: { removed?: boolean }) => !t.removed).map((t: { tag: string }) => t.tag);
  const [a, setA] = useState(tags[0] || ''), [b, setB] = useState(tags[1] || '');
  const [bo, setBo] = useState('3'), [date, setDate] = useState('2026-12-09'), [shownDate, setShownDate] = useState('2026-12-09');
  const [checked, setChecked] = useState(false);   // the warning appears after the first change, as before
  if (tags.length < 2) return <>
    <h2>Create match</h2>
    <div className="box empty">Add at least two teams first.<br /><br /><button className="btn pri" onClick={() => go('teams')}>Go to Teams</button></div>
  </>;
  const dupe = (): Series | undefined => D().series.find((x: Series) => !x.removed && matchKey(x) === matchKey({ a, b, date, bo: +bo }));
  const same = a === b, d = !same && dupe();
  const warn = !checked ? '' : same ? 'Choose two different teams.' : d ? 'This match already exists. Create opens it instead of making a second one.' : '';
  const make = (): Series => { const x = dupe(); if (x) return x; const s = { id: 'm' + Date.now().toString(36), a, b, bo: +bo, date, removed: false }; D().series.unshift(s); return s; };
  const change = (set: (v: string) => void) => (e: { target: { value: string } }) => { set(e.target.value); setChecked(true); };
  return <>
    <h2>Create match</h2>
    <div className="box" style={{ maxWidth: 640 }}>
      <div className="row" style={{ gap: 20, alignItems: 'flex-end' }}>
        <label className="lbl">Team A<span className="tpick"><span id="cAi"><Ini tag={a} size={34} /></span><select className="field" id="cA" style={{ width: 200 }} value={a} onChange={change(setA)}><TeamOptions tags={tags} /></select></span></label><b style={{ paddingBottom: 8 }}>VS</b>
        <label className="lbl">Team B<span className="tpick"><span id="cBi"><Ini tag={b} size={34} /></span><select className="field" id="cB" style={{ width: 200 }} value={b} onChange={change(setB)}><TeamOptions tags={tags} /></select></span></label>
      </div>
      <div className="row" style={{ marginTop: 18, gap: 20 }}>
        <label className="lbl">Best of<select className="field" id="cBo" value={bo} onChange={e => { change(setBo)(e); setShownDate(date); }}><option>1</option><option>3</option><option>5</option><option>7</option></select></label>
        <label className="lbl">Start date<span className="row" style={{ gap: 10, flexWrap: 'nowrap' }}><input type="date" className="field" id="cD" value={date} onChange={e => { change(setDate)(e); setShownDate(e.target.value); }} /><span className="sub" id="cDn">{niceDate(shownDate)}</span></span></label>
      </div>
      <p className="sub" id="cWarn" style={{ color: 'var(--red)', minHeight: 18, margin: '12px 0 0' }}>{warn}</p>
      <div className="row" style={{ marginTop: 8 }}>
        <button className="btn pri lg" id="cGo" disabled={checked && same} onClick={() => { const s = make(); setupGame(s.id); }}>Create &amp; set up game 1</button>
        <button className="btn ghost" id="cOnly" disabled={checked && same} onClick={() => { const s = make(); toast('Match created'); go('matchdetail', s.id); }}>Create only</button>
      </div>
    </div>
  </>;
}
