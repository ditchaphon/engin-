// Tournament list (home page): SYSTEM-DOC section 3.1. It was PAGES.tours in index.html.
import type { KeyboardEvent, MouseEvent } from 'react';
import { S, lib, useS, type Tour } from '../store';
import { daysBetween, hue, niceDate, plural, todayISO, tourInitials, tourStatus } from '../util';
import { IcoImport, IcoPlus, IcoTrophy } from '../icons';

// design prototype: a tournament whose folder can't be found (Settings › simulate)
const MISSING_TOUR = { name: 'Summer League 2026', folder: 'D:\\NREL Tournaments\\Summer League 2026' };

function Timeline({ t }: { t: Tour }) {
  if (!t.start || !t.end) return null;
  const now = todayISO(), total = Math.max(1, daysBetween(t.start, t.end)), gone = daysBetween(t.start, now);
  const pct = Math.max(0, Math.min(100, gone / total * 100));
  return <div className="tl"><div className="tl-bar"><i style={{ width: `${pct}%` }} /></div><div className="tl-row"><span>{niceDate(t.start)}</span><span>{niceDate(t.end)}</span></div></div>;
}

const Stat = ({ n, w }: { n: number; w: string }) => <div className={n ? '' : 'z'}><b>{n}</b><span>{`${w}${n === 1 ? '' : w === 'Match' ? 'es' : 's'}`}</span></div>;

function openMenu(e: MouseEvent<HTMLButtonElement>, t: Tour) {
  e.stopPropagation();
  const b = e.currentTarget;
  if (lib.popAnchor() === b) return lib.closePop();
  lib.pop(b, [
    { label: 'Open', icon: 'open', run: () => lib.openTour(S.tours.indexOf(t)) },
    { label: 'Edit', icon: 'edit', run: () => lib.tourForm(t) },
    { label: 'Show in folder', icon: 'folder', run: () => lib.revealFolder(t.folder || '') },
    { label: 'Remove from list', icon: 'trash', danger: true, sep: true, run: () => lib.confirmBox('Remove from list?', `<b>${lib.esc(t.name)}</b> leaves this list. Its files stay in ${lib.esc(t.folder)}.`, 'Remove', () => { S.tours.splice(S.tours.indexOf(t), 1); lib.render(); lib.toast('Removed from list – files kept'); }) },
  ], { right: true, focus: e.detail === 0 });
}

function TourCard({ t }: { t: Tour }) {
  const i = S.tours.indexOf(t), st = tourStatus(t), db = t.db;
  const ms = db.series.filter(x => !x.removed).length, tms = db.teams.filter(x => !x.removed).length;
  const open = (e: MouseEvent) => { if (!(e.target as Element).closest('.more')) lib.openTour(i); };
  const key = (e: KeyboardEvent) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); lib.openTour(i); } };
  return (
    <article className={`tourc ${st.k === 'end' ? 'done' : ''}`} data-open={i} tabIndex={0} aria-label={`Open ${t.name}`} onClick={open} onKeyDown={key}>
      <div className="tc-body">
        <div className="tc-top">
          {t.logo ? <span className="tc-lg" style={{ backgroundImage: `url('${t.logo}')` }} />
            : <span className="tc-lg" style={{ background: `hsl(${hue(t.name)} 30% 34%)` }}>{tourInitials(t.name)}</span>}
          <div className="tc-name"><h3>{t.name}</h3>{t.start || t.end ? null : <div>No dates set</div>}</div>
          <button className="more" data-tm={i} aria-label={`More for ${t.name}`} aria-haspopup="menu" aria-expanded="false" onClick={e => openMenu(e, t)}>···</button>
        </div>
        <Timeline t={t} />
        <div className="tc-stats"><Stat n={tms} w="Team" /><Stat n={ms} w="Match" /></div>
      </div>
    </article>
  );
}

function MissingTour() {
  if (!S.sim.tourMissing) return null;
  const t = MISSING_TOUR;
  const locate = async () => { const pth = await lib.choosePath({ kind: 'folder', title: 'Where is Summer League 2026 now?', hint: 'Choose the tournament folder. It has a tournament.json file.', needTour: true }); if (pth) lib.toast('Summer League 2026 found – folder updated'); };
  const remove = () => lib.confirmBox('Remove from list?', `<b>${lib.esc(t.name)}</b> leaves this list. If its folder turns up, add it again with Import folder.`, 'Remove', () => { lib.setSim('tourMissing', false); lib.render(); lib.toast('Removed from list'); });
  return <>
    <div className="tm-sec">Can't open <b>1</b></div>
    <div className="tm-grid"><article className="tourc err" aria-label={`${t.name} can't be opened`}>
      <div className="tc-body"><div className="tc-top"><span className="tc-lg">{tourInitials(t.name)}</span><div className="tc-name"><h3>{t.name}</h3></div></div>
        <div className="tc-err"><b>Folder not found</b><span>It may have been moved, renamed or be on a drive that isn't connected.</span><code>{t.folder}</code></div>
        <div className="tc-act"><button className="btn pri sm" data-tloc="" onClick={locate}>Locate folder…</button><button className="btn txt" data-trm="" onClick={remove}>Remove from list</button></div></div>
    </article></div>
  </>;
}

function TourGrid() {
  const q = (S.ui.tq || '').trim().toLowerCase();
  const list = S.tours.filter(t => !q || t.name.toLowerCase().includes(q)).map(t => ({ t, st: tourStatus(t) }));
  if (!list.length) return <div className="nx quiet">No tournament matches “{S.ui.tq}”.</div>;
  const act = list.filter(x => x.st.rank < 4).sort((a, b) => a.st.rank - b.st.rank || (a.t.start || '9').localeCompare(b.t.start || '9'));
  const old = list.filter(x => x.st.rank === 4).sort((a, b) => (b.t.end || '').localeCompare(a.t.end || ''));
  return <>
    <MissingTour />
    {act.length || !old.length ? <>
      {old.length ? <div className="tm-sec">Now &amp; upcoming <b>{act.length}</b></div> : null}
      <div className="tm-grid">{act.map(x => <TourCard key={x.t.id + '|' + S.tours.indexOf(x.t)} t={x.t} />)}</div>
    </> : null}
    {old.length ? <>
      <div className="tm-sec">Finished <b>{old.length}</b></div>
      <div className="tm-grid">{old.map(x => <TourCard key={x.t.id + '|' + S.tours.indexOf(x.t)} t={x.t} />)}</div>
    </> : null}
  </>;
}

/** Import folder · New tournament (header on the list, in the middle when the list is empty) */
const Acts = () => <>
  <button className="btn line" data-import="" title="Import folder" aria-label="Import folder" onClick={() => lib.addExisting()}><IcoImport /><span className="btxt">Import folder</span></button>
  <button className="btn pri" data-newtour="" title="New tournament" aria-label="New tournament" onClick={() => lib.tourForm(null)}><IcoPlus /><span className="btxt">New tournament</span></button>
</>;

export function ToursActions() {
  useS();
  return !S.loading && S.tours.length ? <Acts /> : null;
}

export function ToursPage() {
  useS();
  if (S.loading) return <div className="empty">Reading tournaments…</div>;
  if (!S.tours.length) return (
    <div className="tm"><div className="tempty"><div className="ic"><IcoTrophy /></div><h2>No tournaments yet</h2>
      <p className="sub">A tournament keeps your teams, players, match schedule and results in one place.</p><div className="row"><Acts /></div></div></div>
  );
  return (
    <div className="tm">
      <div className="tm-head">
        <div><h2>Your tournaments</h2><div className="sub">{plural(S.tours.length + (S.sim.tourMissing ? 1 : 0), 'tournament')}</div></div>
        {S.tours.length >= 6 ? <div className="tm-act"><input className="srch" id="tq" type="search" placeholder="Search" value={S.ui.tq || ''} aria-label="Search tournaments"
          onChange={e => { S.ui.tq = e.target.value; lib.render(); }} /></div> : null}
      </div>
      <div id="tgrid"><TourGrid /></div>
    </div>
  );
}
