// Match detail: score board and games of one match (SYSTEM-DOC 4.3). It was PAGES.matchdetail.
import { useEffect, type MouseEvent } from 'react';
import { S, useS, type Series } from '../store';
import { D, ser, score, finished, nextN, playedOf, gamesOf, go, setupGame, openManual, pop, editMatch, render, toast, confirmBox } from '../legacy.js';
import { niceDate } from '../util';
import { Hc, Ini } from '../ui';

export function MatchDetailPage() {
  useS();
  const s: Series | undefined = ser(S.detail) || D().series[0];
  useEffect(() => { if (!s) go('match'); }, [s]);
  if (!s) return null;
  S.detail = s.id;
  const [a, b] = score(s), done = finished(s), next = nextN(s.id), L = S.live, live = L?.sid === s.id, played = playedOf(s.id).length, need = Math.ceil(s.bo / 2);
  const st = live ? <span className="mst live">{`● Live · Game ${L!.n}`}</span> : done ? <span className="mst done">Finished</span> : played ? <span className="mst prog">In progress</span> : <span className="mst wait">Not started</span>;
  const gl = gamesOf(s.id).slice().sort((x, y) => (+!x.win - +!y.win) || x.n - y.n);
  const more = (e: MouseEvent<HTMLButtonElement>) => { e.stopPropagation(); pop(e.currentTarget, [
    { label: 'Edit match', icon: 'edit', run: () => editMatch(s) },
    { label: s.removed ? 'Restore match' : 'Remove match', danger: !s.removed, run: () => s.removed
      ? (s.removed = false, render(), toast('Match restored'))
      : confirmBox('Remove this match?', `It is hidden from the list. Its ${gamesOf(s.id).length} games stay in the rankings.`, 'Remove', () => { s.removed = true; go('match'); toast('Match removed – games kept'); }) }], { right: true }); };
  return <>
    <h2>{`${s.a} vs ${s.b} `}{st}<span className="sp" />
      {live ? <button className="btn live" onClick={() => go('live')}>● Open controller</button>
        : done ? null : <><button className="btn ghost sm" id="addM" onClick={() => openManual(null, s.id)}>Add game by hand</button>
          <button className="btn pri" id="sg" disabled={!!L} title={L ? 'Another game is live' : undefined} onClick={() => setupGame(s.id)}>{`Set up game ${next} ›`}</button></>}
      <button className="btn ghost sm" id="mdMore" aria-label="More for this match" aria-haspopup="menu" onClick={more}>···</button></h2>
    <div className="sb">
      <div className={`sb-t ${a < b && done ? 'lose' : ''}`}><Ini tag={s.a} size={52} /><b>{s.a}</b></div>
      <div className="sb-s">{a}<i>–</i>{b}</div>
      <div className={`sb-t r ${b < a && done ? 'lose' : ''}`}><b>{s.b}</b><Ini tag={s.b} size={52} /></div>
    </div>
    <div className="sb-meta">{`BO${s.bo} · First to ${need} win${need === 1 ? '' : 's'} · ${niceDate(s.date) || 'No date'}`}</div>
    <h3 style={{ marginTop: 26 }}>Games</h3>
    {gl.length ? <div className="box" style={{ padding: 0, overflow: 'auto' }}><table className="ptable"><tbody>
      <tr><th>Game</th><th>Blue</th><th>Red</th><th>Draft</th><th>Winner</th><th>Time</th></tr>
      {gl.map(g => { const heroes = [...g.players.blue, ...g.players.red].map(p => p.hero).filter(Boolean);
        return <tr key={g.id} className="pr" data-game={g.id} onClick={() => { S.ui.backTo = 'matchdetail'; go('game', g.id); }}>
          <td>{g.win ? 'Game ' + g.n : <span className="sub">Unfinished</span>}</td><td className="tblue"><b>{g.blue}</b></td><td className="tred"><b>{g.red}</b></td>
          <td><span className="chips">{heroes.length ? heroes.map((h, i) => <Hc key={i} name={h} cls="sm" />) : <span className="sub">No draft</span>}</span></td>
          <td>{g.win ? <><b>{g.win}</b> won</> : <span className="sub">Not counted</span>} {g.edited ? <span className="tag hand">edited</span> : null}</td>
          <td>{g.dur && g.dur !== '00:00' ? g.dur : <span className="sub">—</span>}</td></tr>; })}
    </tbody></table></div>
      : <p className="sub" style={{ margin: 0 }}>No games played yet.</p>}
  </>;
}
