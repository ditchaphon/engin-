// Teams: one card per team (SYSTEM-DOC 4.4). It was PAGES.teams.
import { S, useS, type Team } from '../store';
import { D, go, render, toast, pop, confirmBox, esc, team, openTeamImport, NEW_TEAM } from '../legacy.js';
import { hue } from '../util';
import { Ini } from '../ui';

export function TeamsPage() {
  useS();
  const list = D().teams.filter(t => S.ui.showRemovedTeams || !t.removed), removedN = D().teams.filter(t => t.removed).length;
  const more = (b: HTMLButtonElement, tag: string) => { const t: Team = team(tag)!; pop(b, t.removed
    ? [{ label: 'Restore', run: () => { t.removed = false; render(); toast(t.tag + ' restored'); } }]
    : [{ label: 'Remove', danger: true, run: () => confirmBox('Remove team?', `<b>${esc(t.tag)}</b> stays in old games but can't be chosen for new matches. You can restore it.`, 'Remove', () => { t.removed = true; render(); toast(t.tag + ' removed'); }) }]); };
  const add = () => { S.tdraft = { isNew: true, of: null, t: { tag: '', id: '', name: '', color: `hsl(${hue('t' + Date.now())} 30% 35%)`, logo: '', removed: false, members: [] } }; go('teamdetail', NEW_TEAM); };
  return <>
    <h2>Teams<span className="sp" /><button className="btn line sm" id="tImpAll" title="Paste teams and players from Excel or Google Sheets" onClick={() => openTeamImport(null, render)}>Import teams…</button>
      {removedN ? <label className="switch" style={{ textTransform: 'none', fontSize: 13, fontWeight: 600 }}><button className={`toggle ${S.ui.showRemovedTeams ? 'on' : ''}`} id="shRT" onClick={() => { S.ui.showRemovedTeams = !S.ui.showRemovedTeams; render(); }} />{` Show removed (${removedN})`}</label> : null}</h2>
    <div className="row" style={{ gap: 16 }}>
      <button className="tcard add" id="addT" onClick={add}><span className="pl">+</span><b>New team</b></button>
      {list.map(t => <div key={t.tag} className={`tcard ${t.removed ? 'removed' : ''}`}><button className="more" data-tmore={t.tag} aria-label="More" onClick={e => { e.stopPropagation(); more(e.currentTarget, t.tag); }}>···</button>
        <button style={{ all: 'unset', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }} data-team={t.tag} onClick={() => { S.ui.member = 0; go('teamdetail', t.tag); }}><Ini tag={t.tag} size={80} />{t.name || t.tag}
          <span className="sub">{`${t.name && t.name !== t.tag ? t.tag + ' · ' : ''}${t.members.filter(m => !m.squad || m.squad === 'main').length} players`}</span>{t.removed ? <span className="tag off">Removed</span> : null}</button></div>)}
    </div>
  </>;
}
