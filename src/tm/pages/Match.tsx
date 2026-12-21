// Match: the match pool, every match with its games, filtered as you change the filters (SYSTEM-DOC 4.3).
// It was PAGES.match and matchPool().
import { Fragment, type MouseEvent } from 'react';
import { S, useS, type Game, type Series, type Side } from '../store';
import { D, go, openManual, filteredGames, finished, gamesOf, score, ser, pop, confirmBox, render, toast, gameLabel, dmy, xlsx } from '../legacy.js';
import { niceDate } from '../util';
import { Hc, Ini, Options } from '../ui';

interface GF { team: string; pick: string; pickSide: string; ban: string; banSide: string; from: string; to: string; dateMode: string; order: string; page: number; [k: string]: string | number }

const shortD = (d: string) => { const [y, m, dd] = d.split('-'); return `${+dd!} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+m! - 1]} ${y}`; };
const sideTxt = (v: string) => v ? ` (${v === 'blue' ? 'Blue' : 'Red'})` : '';

function Draft({ g, sd }: { g: Game; sd: Side }) {
  const pk = g.players[sd].map(p => p.hero).filter(Boolean), bn = g.bans[sd].filter(Boolean);
  return <span className={`draft ${sd[0]}`}>{pk.length || bn.length ? <>{pk.map((h, i) => <Hc key={i} name={h} cls="sm" />)}{bn.length ? <><i />{bn.map((h, i) => <Hc key={'b' + i} name={h} cls="sm ban" />)}</> : null}</> : <span className="no">No draft</span>}</span>;
}

function exportPool(all: Game[]) {
  const rows = [['Date', 'Match', 'Game', 'Blue side', 'Blue picks', 'Blue bans', 'Red side', 'Red picks', 'Red bans', 'Winner', 'Duration'],
    ...all.map(g => { const s = ser(g.sid); return [dmy(g.date), s ? `${s.a} vs ${s.b} (BO${s.bo})` : '', g.n, g.blue, g.players.blue.map(p => p.hero).filter(Boolean).join(', '), g.bans.blue.filter(Boolean).join(', '),
      g.red, g.players.red.map(p => p.hero).filter(Boolean).join(', '), g.bans.red.filter(Boolean).join(', '), g.win || '', g.dur || '']; })];
  const name = (S.tour?.name || 'tournament').replace(/[\\/:*?"<>|]+/g, '_') + ' - match pool.xlsx';
  const a = document.createElement('a'); a.href = URL.createObjectURL(xlsx([['Match pool', rows]])); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast('Saved ' + name);
}

function MatchPool() {
  const f = S.ui.gf as GF, all: Game[] = filteredGames(), per = 10, pages = Math.max(1, Math.ceil(all.length / per)); if (f.page >= pages) f.page = 0;
  const gs = D().games;
  const tags = D().teams.filter(t => !t.removed).map(t => t.tag);
  const picked = [...new Set(gs.flatMap(g => [...g.players.blue, ...g.players.red].map(p => p.hero)).filter(Boolean))].sort();
  const banned = [...new Set(gs.flatMap(g => [...g.bans.blue, ...g.bans.red]).filter(Boolean))].sort();
  const redo = () => { f.page = 0; render(); };
  const Seg = ({ k }: { k: string }) => <span className="seg" title="Side">{[['', 'Any'], ['blue', 'Blue'], ['red', 'Red']].map(([v, l]) => <button key={v} type="button" className={`${f[k] === v ? 'on' : ''} ${v ? v[0] : ''}`} data-side={k} data-v={v} onClick={() => { f[k] = v!; redo(); }}>{l}</button>)}</span>;
  const chips = ([
    f.team && ['team', f.team],
    f.pick && ['pick', 'Picked: ' + f.pick + sideTxt(f.pickSide)],
    f.ban && ['ban', 'Banned: ' + f.ban + sideTxt(f.banSide)],
    (f.from || f.to) && ['date', f.dateMode === '7' ? 'Last 7 days' : f.dateMode === '30' ? 'Last 30 days' : f.from && f.to ? `${shortD(f.from)} – ${shortD(f.to)}` : f.from ? 'From ' + shortD(f.from) : 'Until ' + shortD(f.to)],
  ].filter(Boolean)) as [string, string][];
  const n = all.length, games = (x: number) => `${x} game${x === 1 ? '' : 's'}`, nPlayed = all.filter(g => g.win).length;
  const custom = f.dateMode === 'custom' || (!!(f.from || f.to) && !f.dateMode);
  // one row per match; filters on heroes keep only matches with a matching game
  const heroF = !!(f.pick || f.ban), byMatch: Record<string, Game[]> = {};
  all.forEach(g => (byMatch[g.sid] = byMatch[g.sid] || []).push(g));
  const removedN = D().series.filter(x => x.removed).length;
  const ms = D().series.filter(x => S.ui.showRemoved || !x.removed).filter(x => {
    if (byMatch[x.id]) return true; if (heroF) return false;
    if (f.team && x.a !== f.team && x.b !== f.team) return false;
    const d = x.date || ''; if (f.from && d < f.from) return false; if (f.to && d > f.to) return false; return true; });
  ms.sort((a, b) => ((a.date || '') + a.id).localeCompare((b.date || '') + b.id) * (f.order === 'new' ? -1 : 1));
  const mPer = 10, mPages = Math.max(1, Math.ceil(ms.length / mPer)); if (f.page >= mPages) f.page = 0;
  const mShown = ms.slice(f.page * mPer, f.page * mPer + mPer), openM = (S.ui.openM || (S.ui.openM = {})) as Record<string, boolean>;
  const plural2 = (x: number, w: string) => `${x} ${w}${x === 1 ? '' : w === 'match' ? 'es' : 's'}`;
  const L = S.live;
  const status = (x: Series) => L?.sid === x.id ? <span className="mst live">{`● Live · G${L.n}`}</span> : finished(x) ? <span className="mst done">Finished</span> : gamesOf(x.id).length ? <span className="mst prog">In progress</span> : <span className="mst wait">Not started</span>;
  const more = (e: MouseEvent<HTMLButtonElement>, x: Series) => { e.stopPropagation(); pop(e.currentTarget, x.removed
    ? [{ label: 'Restore match', run: () => { x.removed = false; render(); toast('Match restored'); } }]
    : [{ label: 'Remove match', danger: true, run: () => confirmBox('Remove this match?', `It is hidden from the list. Its ${gamesOf(x.id).length} games stay in the rankings.`, 'Remove', () => { x.removed = true; render(); toast('Match removed – games kept'); }) }], { right: true }); };
  const rowsFor = (x: Series) => {
    const [sa, sb] = score(x), gl = (byMatch[x.id] || []).slice().sort((a, b) => (+!a.win - +!b.win) || a.n - b.n), open = chips.length ? true : !!openM[x.id], live = L?.sid === x.id;
    return <Fragment key={x.id}>
      <tr className={`mr ${open ? 'open' : ''} ${x.removed ? 'removed' : ''}`} data-mx={x.id} onClick={e => { if ((e.target as HTMLElement).closest('button')) return; openM[x.id] = !openM[x.id]; render(); }}>
        <td><span className="mx">▶</span></td>
        <td><span className="mteams"><span className={sa < sb ? 'lose' : ''}><Ini tag={x.a} size={24} />{` ${x.a}`}</span><span className="sc">{`${sa} – ${sb}`}</span><span className={sb < sa ? 'lose' : ''}>{`${x.b} `}<Ini tag={x.b} size={24} /></span></span></td>
        <td>{`BO${x.bo}`}</td><td>{niceDate(x.date)}</td><td>{status(x)}</td>
        <td><span className="mact"><button className={`btn ${live ? 'live' : 'ghost'} sm`} data-enter={x.id} onClick={() => L?.sid === x.id ? go('live') : go('matchdetail', x.id)}>{live ? 'Open controller' : 'Open'}</button><button className="btn ghost sm" data-sm={x.id} aria-label="More for this match" onClick={e => more(e, x)}>···</button></span></td></tr>
      {open ? (gl.length ? gl.map(g => <tr key={g.id} className="gr" data-game={g.id} onClick={() => { S.ui.backTo = 'match'; go('game', g.id); }}><td>{gameLabel(g)}</td><td colSpan={2}><span className="row" style={{ gap: 10, flexWrap: 'nowrap' }}><Draft g={g} sd="blue" /><span className="dvs">vs</span><Draft g={g} sd="red" /></span></td>
          <td>{g.win ? <><b>{g.win}</b> won</> : <span className="sub">Not counted</span>}</td><td>{g.dur && g.dur !== '00:00' ? g.dur : <span className="sub">—</span>}</td><td /></tr>)
        : <tr className="gx"><td colSpan={6}>No games played yet</td></tr>) : null}
    </Fragment>;
  };
  const pick = (k: string, also?: string) => (e: { target: { value: string } }) => { f[k] = e.target.value; if (also && !f[k]) f[also] = ''; redo(); };
  const dateMode = (v: string) => { f.dateMode = v;
    if (v === '7' || v === '30') { const d = new Date(); f.to = d.toISOString().slice(0, 10); d.setDate(d.getDate() - (+v - 1)); f.from = d.toISOString().slice(0, 10); }
    else if (v === '') { f.from = f.to = ''; }
    redo(); };
  const unf = (k: string) => { if (k === 'team') f.team = ''; if (k === 'pick') f.pick = f.pickSide = ''; if (k === 'ban') f.ban = f.banSide = ''; if (k === 'date') { f.from = f.to = ''; f.dateMode = ''; } redo(); };
  return <div id="mpool">
    <div className="frow">
      <select className="field" id="fT" aria-label="Team" value={f.team} onChange={pick('team')}><Options list={tags} blank="All teams" /></select>
      <span className="fgrp"><select className="field" id="fP" aria-label="Picked hero" value={f.pick} onChange={pick('pick', 'pickSide')}><Options list={picked} blank="Any picked hero" /></select>{f.pick ? <Seg k="pickSide" /> : null}</span>
      <span className="fgrp"><select className="field" id="fB" aria-label="Banned hero" value={f.ban} onChange={pick('ban', 'banSide')}><Options list={banned} blank="Any banned hero" /></select>{f.ban ? <Seg k="banSide" /> : null}</span>
      <span className="fgrp"><select className="field" id="fD" aria-label="Date" value={custom ? 'custom' : f.dateMode === '7' || f.dateMode === '30' ? f.dateMode : ''} onChange={e => dateMode(e.target.value)}><option value="">Any date</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="custom">Custom range…</option></select>
        {custom ? <><input type="date" className="field" id="fF" value={f.from} aria-label="From" max={f.to || undefined} onChange={e => { f.from = e.target.value; f.dateMode = 'custom'; redo(); }} /><span className="sub">–</span><input type="date" className="field" id="fTo" value={f.to} aria-label="To" min={f.from || undefined} onChange={e => { f.to = e.target.value; f.dateMode = 'custom'; redo(); }} /></> : null}</span>
      {chips.length ? <button className="btn txt fclear" id="fClr" onClick={() => { S.ui.gf = { team: '', pick: '', pickSide: '', ban: '', banSide: '', from: '', to: '', dateMode: '', order: f.order, page: 0 }; render(); }}>Clear all</button> : null}
      <span style={{ flex: 1 }} /><button className="btn line sm" id="fExp" disabled={!n} title="Save the games in this list as an Excel file" onClick={() => exportPool(all)}>Export</button>
    </div>
    {chips.length ? <div className="chips2">{chips.map(([k, t]) => <span key={k} className="chip2">{t}<button data-unf={k} aria-label={`Remove ${t}`} onClick={() => unf(k)}>✕</button></span>)}</div> : null}
    {mShown.length ? <div className="box" style={{ padding: 0, overflow: 'auto' }}><table className="ptable"><tbody>
      <tr><th style={{ width: 28 }} /><th>{`${plural2(ms.length, 'match')} · ${games(nPlayed)}`}</th><th>Format</th><th className="sortable" id="fSort" title="Change order" onClick={() => { f.order = f.order === 'new' ? 'old' : 'new'; redo(); }}>{`Date ${f.order === 'new' ? '▼' : '▲'}`}</th><th>Status</th><th /></tr>
      {mShown.map(rowsFor)}</tbody></table></div>
      : <div className="box empty">{D().series.length ? 'No matches match these filters.' : <>No matches yet.<br /><br /><button className="btn pri" onClick={() => go('newmatch')}>+ New match</button></>}</div>}
    <div className="pfoot">{removedN ? <label className="switch"><button className={`toggle ${S.ui.showRemoved ? 'on' : ''}`} id="shR" onClick={() => { S.ui.showRemoved = !S.ui.showRemoved; render(); }} />{` Show removed (${removedN})`}</label> : null}<span style={{ flex: 1 }} />
      {mPages > 1 ? <div className="pager" style={{ margin: 0 }}><button id="pgPrev" disabled={!f.page} style={{ padding: '0 10px' }} onClick={() => { f.page--; render(); }}>Previous</button>{Array.from({ length: mPages }, (_, i) => <button key={i} className={i === f.page ? 'on' : ''} data-pgn={i} onClick={() => { f.page = i; render(); }}>{i + 1}</button>)}<button id="pgNext" disabled={!(f.page < mPages - 1)} style={{ padding: '0 10px' }} onClick={() => { f.page++; render(); }}>Next</button></div> : null}</div>
  </div>;
}

export function MatchPage() {
  useS();
  return <>
    <h2>Match<span className="sp" /><button className="btn ghost sm" id="manualBtn" onClick={() => openManual(null)}>Add result manually</button><button className="btn pri sm" onClick={() => go('newmatch')}>+ New match</button></h2>
    <MatchPool />
  </>;
}
