// Team page: name, ID, logo and the roster, edited as a draft with a save bar (SYSTEM-DOC 4.4). It was PAGES.teamdetail.
// As before, the page is drawn again from the draft (S.tdraft) on every render(): the body is keyed by a
// counter so its uncontrolled fields start from the draft each time. Typing only refreshes the save bar.
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { S, useS, type Member, type Team } from '../store';
import { D, go, render, toast, confirmBox, esc, team, ROLES, teamStats, pct, SQUADS, sortSquad, PHOTO_HINT, NEW_TEAM, teamDirty, teamAbbr, openTeamImport, pickImage, cropPhoto } from '../legacy.js';
import { initials } from '../util';
import { ChangeInput, RoleOptions } from '../ui';

interface Draft { isNew?: boolean; of: Team | null; t: Team }
const barSubs = new Set<() => void>();
const barChanged = () => barSubs.forEach(f => f());

function SaveBar({ t, real, isNew }: { t: Team; real: Team | null; isNew: boolean }) {
  const [, setTick] = useState(0), [errTitle, setErrTitle] = useState<string>();
  useEffect(() => { const f = () => setTick(x => x + 1); barSubs.add(f); return () => { barSubs.delete(f); }; }, []);
  const err = S.tsaveErr as string | null, ok = !!(t.name.trim() && t.tag), d = !err && !isNew && teamDirty();
  const save = () => {
    if (S.sim.saveFail) { S.tsaveErr = 'the folder is read-only'; setErrTitle('The tournament folder is read-only. Your changes are still here: try again, or discard them.'); barChanged(); return; }
    S.tsaveErr = null;
    if (isNew) { if (!t.name.trim() || !t.tag) return toast('Add a team name and ID'); if (team(t.tag)) return toast('That ID is taken');
      const nt = JSON.parse(JSON.stringify(t)) as Team; delete nt._idT; nt.name = nt.name.trim(); nt.id = nt.tag;
      nt.members = nt.members.filter(m => m.ign.trim() || m.name.trim() || m.photo);
      D().teams.push(nt); S.tdraft = null; S.detail = nt.tag; render(); toast(`${nt.name} created`); return; }
    const old = real!.tag;
    if (t.tag !== old) { if (!t.tag || team(t.tag)) { toast('That ID is taken'); return; } D().series.forEach(s => { if (s.a === old) s.a = t.tag; if (s.b === old) s.b = t.tag; }); }
    t.members = t.members.filter(m => m.ign.trim() || m.name.trim() || m.photo);   // empty cards are dropped
    Object.assign(real!, JSON.parse(JSON.stringify(t))); S.detail = real!.tag; S.tdraft = null; render(); toast('Saved'); };
  const discard = () => { S.tdraft = null; S.tsaveErr = null; if (isNew) return go('teams'); render(); toast('Changes discarded'); };
  return <div className={`savebar ${err ? 'err dirty' : isNew || d ? 'dirty' : ''}`} id="saveBar">
    <span className="sbt" title={err ? errTitle : undefined}>{err ? <><i />{`Couldn't save · ${err}`}</> : isNew ? <><i />New team · not created yet</> : d ? <><i />Unsaved changes</> : '✓ All changes saved'}</span>
    <span style={{ flex: 1 }} /><button className="btn ghost sm" id="tDiscard" disabled={!err && !isNew && !d} onClick={discard}>{isNew ? 'Cancel' : 'Discard'}</button>
    <button className="btn pri sm" id="tSave" disabled={err ? false : isNew ? !ok : !d} title={!err && isNew ? (ok ? '' : 'Add a team name and ID first') : undefined} onClick={save}>{err ? 'Try again' : isNew ? 'Create team' : 'Save changes'}</button></div>;
}

export function TeamDetailPage() {
  useS();
  const gen = useRef(0); gen.current++;
  const nameRef = useRef<HTMLInputElement>(null), idRef = useRef<HTMLInputElement>(null);
  const isNew = S.detail === NEW_TEAM && !!(S.tdraft as Draft | null)?.isNew;
  const real = isNew ? null : team(S.detail as string) || null;
  useEffect(() => { if (!isNew && !real) go('teams'); });
  useLayoutEffect(() => { if (isNew && !(S.tdraft as Draft | null)?.t.name) nameRef.current?.focus(); });
  if (!isNew && !real) return null;
  if (real) { real.members.forEach(m => { if (!m.squad) m.squad = 'main'; });
    if ((S.tdraft as Draft | null)?.of !== real) S.tdraft = { of: real, t: JSON.parse(JSON.stringify(real)) }; }
  const t = (S.tdraft as Draft).t;
  const sq = (k: string) => t.members.filter(m => m.squad === k).length, nMain = sq('main'), nSub = sq('sub'), nCoach = sq('coach');
  const ts = teamStats().find(x => x.tag === t.tag), stat = `${nMain} player${nMain === 1 ? '' : 's'}${nSub ? ` · ${nSub} sub${nSub === 1 ? '' : 's'}` : ''}${nCoach ? ` · ${nCoach} coach${nCoach === 1 ? '' : 'es'}` : ''}` + (ts && ts.n ? ` · ${ts.w}W ${ts.l}L · ${pct(ts.wr)} win rate` : ' · No games yet');
  // typing in the header and on the cards: keep the draft current and refresh the save bar
  const typed = (el: HTMLInputElement) => { const k = el.dataset.m?.split('.');
    if (k) (t.members[+k[0]!] as Member)[k[1]!] = el.value;
    else if (el.id === 'tName') { t.name = isNew ? el.value.trim() : (el.value.trim() || t.tag);
      if (isNew && !t._idT) { let v = teamAbbr(t.name), n = 2; const base = v; while (v && team(v)) v = base + n++; t.tag = t.id = v; idRef.current!.value = v; } }
    else if (el.id === 'tId' && isNew) { t.tag = t.id = el.value.trim().toUpperCase(); t._idT = !!t.tag; }
    barChanged(); };
  const memberChanged = (el: HTMLInputElement | HTMLSelectElement) => { const [i, k] = el.dataset.m!.split('.'); const m = t.members[+i!]!; m[k!] = el.value; barChanged();
    if (k === 'squad') { if (m.squad !== 'coach' && !m.role) m.role = 'top'; sortSquad(t); render(); toast(`${m.ign || 'Player'} moved to ${(SQUADS as string[][]).find(x => x[0] === m.squad)![1]}`); return; }
    if (k === 'ign' && !m.photo) render(); };
  const idChanged = (el: HTMLInputElement) => { const v = el.value.trim().toUpperCase();
    if (isNew) { t._idT = !!v; t.tag = t.id = v; el.value = v; if (v && team(v)) toast('That ID is taken'); return barChanged(); }
    if (!v || (v !== real!.tag && team(v))) { toast('That ID is taken'); return render(); }
    t.tag = t.id = v; barChanged(); };
  const addMember = (squad: string) => { const used = t.members.filter(m => m.squad === 'main').map(m => m.role);
    t.members.push({ ign: '', name: '', squad, role: squad === 'coach' ? '' : (ROLES as string[]).find(r => !used.includes(r)) || 'top', photo: '' });
    sortSquad(t); render(); const n = t.members.filter(m => m.squad === squad).length; const ins = document.querySelectorAll<HTMLInputElement>(`.rc.${squad} .rc-ign`); ins[n - 1]?.focus(); };
  const delMember = (i: number) => confirmBox('Remove player?', `<b>${esc(t.members[i]!.ign || 'This player')}</b> leaves ${esc(t.tag)}. Saved games keep the name.`, 'Remove', () => { t.members.splice(i, 1); render(); barChanged(); });
  const photo = (i: number) => { const m = t.members[i]!; pickImage((u: string, n: string) => cropPhoto(u, n, (url: string) => { m.photo = url; render(); barChanged(); })); };
  return <Fragment key={gen.current}>
    <div className="th">
      <button className="th-logo" id="tLogo" style={t.logo ? { backgroundImage: `url(${t.logo})` } : { backgroundColor: t.color }} title="Change logo" onClick={() => pickImage((url: string) => { t.logo = url; t.logoPath = ''; render(); barChanged(); })}>{t.logo ? '' : t.tag.slice(0, 2)}<span>Change</span></button>
      <div className="th-id"><span className="tlab">Team name</span><span className="row" style={{ gap: 4, flexWrap: 'nowrap' }}>
        <ChangeInput ref={nameRef} className="tname" id="tName" defaultValue={isNew ? t.name : (t.name || t.tag)} placeholder="Team name" aria-label="Team name" onInput={e => typed(e.currentTarget)} onCommit={e => { t.name = isNew ? e.target.value.trim() : (e.target.value.trim() || t.tag); barChanged(); }} />
        {t.removed || isNew ? null : <button className="xbtn" id="tDel" aria-label="Remove team" title="Remove team" onClick={() => confirmBox('Remove team?', `<b>${esc(real!.tag)}</b> stays in old games but can't be chosen for new matches.`, 'Remove', () => { t.removed = real!.removed = true; render(); })}><svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M6 1.5h4l.5 1H14V4H2V2.5h3.5zM3.2 5h9.6l-.7 9.5H3.9zm3 1.6v6.2h1.2V6.6zm2.4 0v6.2h1.2V6.6z" /></svg></button>}</span>
        <label className="tid">ID <ChangeInput ref={idRef} id="tId" defaultValue={t.tag} placeholder="e.g. DRG" aria-label="Team ID" title="Short name used in matches. Changing it doesn't update saved games." onInput={e => typed(e.currentTarget)} onCommit={e => idChanged(e.target)} /></label>
        <span className="th-stat">{stat + (t.removed || t.logo ? ' · ' : '')}{t.removed ? <span className="tag off">Removed</span> : null}{t.removed && t.logo ? ' · ' : null}{t.logo ? <button className="btn txt" id="tLogoX" onClick={() => { t.logo = ''; render(); barChanged(); }}>Remove logo</button> : null}</span></div>
      <span className="sp" style={{ flex: 1 }} />{t.removed ? <button className="btn pri sm" id="tRestore" onClick={() => { t.removed = real!.removed = false; render(); toast('Restored'); }}>Restore team</button>
        : <button className="btn line sm" id="tImp" title="Paste many players at once from Excel or Google Sheets" onClick={() => openTeamImport(t, () => { sortSquad(t); render(); })}>Import players…</button>}
    </div>
    {(SQUADS as string[][]).map(([k, title, addLabel]) => { const list = t.members.map((p, i) => [p, i] as const).filter(([p]) => p.squad === k);
      return <Fragment key={k}><div className="sqh"><h3>{title}</h3><span className="sub">{list.length}</span></div>
        <div className="roster">
          {list.map(([p, i]) => <div key={i} className={`rc ${k}`}>
            <div className="rc-top"><button className="rc-x" data-mdel={i} aria-label={`Remove ${p.ign || 'player'}`} title="Remove" onClick={() => delMember(i)}>✕</button></div>
            <button className="rc-face" data-mph={i} style={p.photo ? { backgroundImage: `url(${p.photo})` } : { backgroundColor: t.color }} title={`${p.photo ? 'Change photo' : 'Add photo'} – ${PHOTO_HINT}`} onClick={() => photo(i)}>{p.photo ? '' : initials(p.ign || '?')}<span>Photo</span></button>
            <ChangeInput className="rc-ign" data-m={`${i}.ign`} defaultValue={p.ign} placeholder={k === 'coach' ? 'Nickname' : 'In-game name'} aria-label={k === 'coach' ? 'Nickname' : 'In-game name'} onInput={e => typed(e.currentTarget)} onCommit={e => memberChanged(e.target)} />
            <ChangeInput className="rc-name" data-m={`${i}.name`} defaultValue={p.name} placeholder="Add real name" aria-label="Real name" onInput={e => typed(e.currentTarget)} onCommit={e => memberChanged(e.target)} />
            <span className="rc-sels">
              <span className="rc-role sq" title="Squad role"><select data-m={`${i}.squad`} aria-label="Squad role" defaultValue={p.squad} onChange={e => memberChanged(e.target)}>{(SQUADS as string[][]).map(([v, , , l]) => <option key={v} value={v}>{l}</option>)}</select></span>
              {k === 'coach' ? null : <span className="rc-role" title="Position in game"><select data-m={`${i}.role`} aria-label="Position in game" defaultValue={p.role} onChange={e => memberChanged(e.target)}><RoleOptions /></select></span>}
            </span>
          </div>)}
          <button className="rc add" data-madd={k} onClick={() => addMember(k!)}><span className="pl">+</span>{addLabel}</button>
        </div></Fragment>; })}
    <SaveBar t={t} real={real} isNew={isNew} />
  </Fragment>;
}
