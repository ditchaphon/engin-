// Game detail: both teams' players, bans and items (SYSTEM-DOC 4.3). It was PAGES.game.
import { useEffect, type MouseEvent } from 'react';
import { S, useS, type Series } from '../store';
import { D, ser, go, gameLabel, roleL, openManual, pop, confirmBox, toast, esc } from '../legacy.js';
import { niceDate } from '../util';
import { Hc, Itm } from '../ui';

export function GamePage() {
  useS();
  const g = D().games.find(x => x.id === S.detail);
  useEffect(() => { if (!g) go('match'); }, [g]);
  if (!g) return null;
  const s: Series = ser(g.sid)!;
  const all = [...g.players.blue, ...g.players.red], hasSpell = all.some(p => p.spell), hasEnch = all.some(p => p.ench);
  const Side = ({ sd }: { sd: 'blue' | 'red' }) => (
    <div className={`box gside ${g.win === g[sd] ? 'won' : ''}`}><div className="gside-h"><h3 className={sd === 'blue' ? 'tblue' : 'tred'}>{`${sd} · ${g[sd]}`}</h3>{g.win === g[sd] ? <span className="tag win">Won</span> : null}
      <span className="sp" /><span className="sub">Bans</span><span className="row" style={{ gap: 4, flexWrap: 'nowrap' }}>{g.bans[sd].map((b, i) => <Hc key={i} name={b} cls="sm ban" />)}</span></div>
      <table className="ptable"><tbody><tr><th /><th>Player</th><th>Hero</th><th className="n">K/D/A</th><th className="n">Gold</th><th className="n">Score</th>{hasSpell ? <th>Spell</th> : null}{hasEnch ? <th>Ench.</th> : null}<th>Items</th></tr>
        {g.players[sd].map((p, i) => <tr key={i}><td className="sub">{roleL(p.role)}</td><td><b>{p.name}</b></td><td><span className="row" style={{ gap: 6, flexWrap: 'nowrap' }}><Hc name={p.hero} cls="sm" />{p.hero}</span></td>
          <td className="n">{`${p.k}/${p.d}/${p.a}`}</td><td className="n">{`${(p.gold / 1000).toFixed(1)}k`}</td><td className="n">{p.score}</td>{hasSpell ? <td>{p.spell}</td> : null}{hasEnch ? <td>{p.ench}</td> : null}
          <td><span className="chips">{p.items.map((n, j) => <Itm key={j} n={n} />)}</span></td></tr>)}</tbody></table></div>);
  const more = (e: MouseEvent<HTMLButtonElement>) => { e.stopPropagation(); pop(e.currentTarget, [{ label: 'Delete game', danger: true, run: () => confirmBox('Delete this game?', `${gameLabel(g)} of ${esc(s.a)} vs ${esc(s.b)} is deleted for good. Rankings change.`, 'Delete', () => { D().games.splice(D().games.indexOf(g), 1); toast('Game deleted'); go('matchdetail', s.id); }) }], { right: true }); };
  return <>
    <h2>{`${s.a} vs ${s.b} · ${gameLabel(g)} `}{g.edited ? <span className="tag hand">edited by hand</span> : null}<span className="sp" />
      <button className="btn ghost sm" id="editAll" onClick={() => openManual(g)}>Edit all fields</button><button className="btn ghost sm" id="gMore" aria-label="More for this game" aria-haspopup="menu" onClick={more}>···</button></h2>
    <p className="gsum">{g.win ? <><b>{g.win}</b> won</> : <span className="sub">No result</span>}<i>·</i>{g.dur && g.dur !== '00:00' ? g.dur : '—'}<i>·</i>{niceDate(g.date)}<i>·</i>{`BO${s.bo}`}</p>
    <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(560px,1fr))' }}><Side sd="blue" /><Side sd="red" /></div>
  </>;
}
