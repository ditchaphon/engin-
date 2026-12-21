// Dashboard: summary and team / player / hero rankings (SYSTEM-DOC 4.2). It was PAGES.dashboard.
import { S, useS } from '../store';
import { D, go, teamStats, playerStats, heroStats, pct, HERO_COLS, nextMatch, finished, exportDashboard, render } from '../legacy.js';
import { Hc, Ini } from '../ui';

type HeroRow = ReturnType<typeof heroStats>[number] & Record<string, number | string>;
const sideCls = (k: string) => k.startsWith('b') && k !== 'bans' ? 'cb' : k.startsWith('r') ? 'cr' : '';

function HeroFullTable({ q }: { q: string }) {
  const { key, dir } = S.ui.heroSort as { key: string; dir: number };
  const rows = (heroStats() as HeroRow[]).filter(r => r.hero.toLowerCase().includes(q)).sort((a, b) => (typeof a[key] === 'string' ? (a[key] as string).localeCompare(b[key] as string) : (a[key] as number) - (b[key] as number)) * dir);
  const fmt = (k: string, v: number) => ['wr', 'pt', 'bwr', 'rwr'].includes(k) ? pct(v) : v;
  const sum = (k: string) => rows.reduce((s, r) => s + (r[k] as number), 0);
  const sort = (k: string) => { S.ui.heroSort = { key: k, dir: key === k ? -dir : (k === 'hero' ? 1 : -1) }; render(); };
  return <div className="box hfull"><table><tbody>
    <tr><th>#</th>{(HERO_COLS as string[][]).map(([k, l]) => <th key={k} className={`sort ${k === 'hero' ? '' : 'n'} ${sideCls(k)} ${k === key ? 'sorted' : ''}`} data-sk={k} onClick={() => sort(k)}>{`${l}${k === key ? (dir < 0 ? ' ▼' : ' ▲') : ''}`}</th>)}</tr>
    {rows.map((r, i) => <tr key={r.hero}><td>{i + 1}</td><td><span className="row" style={{ gap: 8, flexWrap: 'nowrap' }}><Hc name={r.hero} cls="sm" /><b>{r.hero}</b></span></td>
      {(HERO_COLS as string[][]).slice(1).map(([k]) => <td key={k} className={`n ${sideCls(k)}`}>{fmt(k, r[k] as number)}</td>)}</tr>)}
    <tr className="tot"><td /><td>Side totals</td><td className="n">{sum('p')}</td><td /><td /><td /><td /><td className="n cb">{sum('bp')}</td><td className="n cb">{pct(sum('bw') / Math.max(1, sum('bp')))}</td><td className="n cr">{sum('rp')}</td><td className="n cr">{pct(sum('rw') / Math.max(1, sum('rp')))}</td><td className="n">{sum('bans')}</td><td className="n cb">{sum('bb')}</td><td className="n cr">{sum('rb')}</td></tr>
  </tbody></table></div>;
}

function Body({ tab, q, G }: { tab: string; q: string; G: number }) {
  if (!G) return <div className="box empty">No saved games yet. Rankings fill in after the first game is saved.<br /><br /><button className="btn pri" onClick={() => go('live')}>Create a game</button></div>;
  if (tab === 'team') { const rows = teamStats().filter(r => r.tag.toLowerCase().includes(q)).sort((a, b) => b.wr - a.wr || b.w - a.w);
    return <div className="box"><table><tbody><tr><th>#</th><th>Team</th><th className="n">Games</th><th className="n">W</th><th className="n">L</th><th className="n">WR</th><th className="n">Kills/g</th><th className="n">Deaths/g</th><th className="n">Gold/g</th></tr>
      {rows.map((r, i) => <tr key={r.tag}><td>{i + 1}</td><td><span className="row" style={{ gap: 8 }}><Ini tag={r.tag} size={24} /><b>{r.tag}</b></span></td><td className="n">{r.n}</td><td className="n">{r.w}</td><td className="n">{r.l}</td><td className="n">{r.n ? pct(r.wr) : '–'}</td><td className="n">{r.kpg.toFixed(1)}</td><td className="n">{r.dpg.toFixed(1)}</td><td className="n">{`${(r.gpg / 1000).toFixed(1)}k`}</td></tr>)}
    </tbody></table></div>; }
  if (tab === 'player') { const rows = playerStats().filter(r => (r.name + r.tag).toLowerCase().includes(q)).sort((a, b) => b.avgScore - a.avgScore);
    return <div className="box"><table><tbody><tr><th>#</th><th>Player</th><th>Team</th><th>Role</th><th className="n">Games</th><th className="n">WR</th><th className="n">K/D/A</th><th className="n">KDA</th><th className="n">Score</th><th>Most played</th></tr>
      {rows.map((r, i) => <tr key={r.tag + '|' + r.name}><td>{i + 1}</td><td><b>{r.name}</b></td><td>{r.tag}</td><td className="sub">{r.role}</td><td className="n">{r.n}</td><td className="n">{pct(r.wr)}</td><td className="n">{`${r.k}/${r.d}/${r.a}`}</td><td className="n">{r.kda.toFixed(1)}</td><td className="n">{r.avgScore.toFixed(1)}</td><td><span className="row" style={{ gap: 6 }}><Hc name={r.top} cls="sm" />{r.top}</span></td></tr>)}
    </tbody></table></div>; }
  if (tab === 'hero' && !heroStats().length) return <div className="box empty">No heroes recorded in the saved games yet.</div>;
  if (S.ui.heroFull) return <HeroFullTable q={q} />;
  const rows = heroStats().filter(r => r.hero.toLowerCase().includes(q)).sort((a, b) => b.p - a.p || b.bans - a.bans).slice(0, 15);
  return <div className="box"><table><tbody><tr><th>#</th><th>Hero</th><th className="n">Picks</th><th className="n">Win rate</th><th className="n">Bans</th></tr>
    {rows.map((r, i) => <tr key={r.hero}><td>{i + 1}</td><td><span className="row" style={{ gap: 8 }}><Hc name={r.hero} cls="sm" /><b>{r.hero}</b></span></td><td className="n">{r.p}</td><td className="n">{r.p ? pct(r.wr) : '–'}</td><td className="n">{r.bans}</td></tr>)}
  </tbody></table></div>;
}

export function DashboardPage() {
  useS();
  const tab = S.ui.dashTab as string, q = (S.ui.q as string).toLowerCase(), G = D().games.length;
  const L = S.live, nx = nextMatch(S.tour), allS = D().series.filter(x => !x.removed), doneS = allS.filter(finished).length, tms = D().teams.filter(x => !x.removed).length;
  return <>
    <h2>Dashboard<span className="sp" /><button className="btn ghost sm" id="exp" disabled={!G} onClick={exportDashboard}>Export data</button></h2>
    <div className="dsum">
      {L ? <div className="dnext live"><div><small>● Live now</small><b>{L.blue}<i>vs</i>{L.red}</b><span className="sub">{`Game ${L.n}`}</span></div><button className="btn live sm" onClick={() => go('live')}>Open controller</button></div>
        : nx ? <div className="dnext"><div><small>Next match</small><b>{nx.a.tag}<i>vs</i>{nx.b.tag}</b><span className="sub">{nx.when}</span></div><button className="btn pri sm" onClick={() => go('live')}>Set up game</button></div>
        : <div className="dnext"><div><small>Next match</small><b style={{ fontSize: 15, color: 'var(--mute)' }}>Every match is finished</b></div><button className="btn ghost sm" onClick={() => go('newmatch')}>+ New match</button></div>}
      <div><small>Matches</small><b>{doneS}<em>{` / ${allS.length}`}</em></b><span className="sub">finished</span></div>
      <div><small>Games</small><b>{G}</b><span className="sub">saved</span></div>
      <div><small>Teams</small><b>{tms}</b><span className="sub">in this tournament</span></div>
    </div>
    <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
      <div className="tabs" style={{ marginBottom: 12 }}>{[['team', 'Team ranking'], ['player', 'Player ranking'], ['hero', 'Hero ranking']].map(([k, l]) => <button key={k} className={`tab ${tab === k ? 'on' : ''}`} data-dt={k} onClick={() => { S.ui.dashTab = k; S.ui.q = ''; render(); }}>{l}</button>)}</div>
      <span className="row" style={{ gap: 8, marginBottom: 12, flexWrap: 'nowrap' }}>
        {tab === 'hero' && G ? <label className="switch"><button className={`toggle ${S.ui.heroFull ? 'on' : ''}`} id="hFull" role="switch" aria-checked={!!S.ui.heroFull} onClick={() => { S.ui.heroFull = !S.ui.heroFull; render(); }} /> Full table</label> : null}
        <input className="search" id="dq" placeholder="Search" value={S.ui.q as string} onChange={e => { S.ui.q = e.target.value; render(); }} /></span>
    </div>
    <Body tab={tab} q={q} G={G} />
  </>;
}
