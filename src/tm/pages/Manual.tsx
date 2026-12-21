// Add result manually / Edit all fields of a game (SYSTEM-DOC 4.3). It was PAGES.manual.
// The fields are uncontrolled, as before: each one writes S.form when the browser fires `change`
// (Enter or leaving the field). Swap and choosing another match draw the fields again from S.form.
import { useState } from 'react';
import { S, bump, useS, type Game, type Player, type Side } from '../store';
import { D, ser, go, render, toast, openManual, gamesOf, HEROES, ITEMS, SPELLS, ENCH } from '../legacy.js';
import { ChangeInput, Hc, Options, RoleOptions } from '../ui';

interface Form { id: string | null; sid: string; n: number; blue: string; red: string; win: string; dur: string; date: string; edited: boolean; from: 'game' | 'new'; gameId?: string;
  bans: Record<Side, string[]>; players: Record<Side, Player[]> }

const formIds = new WeakMap<object, number>(); let nextFormId = 0;
const formKey = (F: object) => { if (!formIds.has(F)) formIds.set(F, ++nextFormId); return formIds.get(F)!; };

const Lock = () => <svg viewBox="0 0 16 16" width="11" height="11" fill="currentColor" style={{ opacity: .6 }}><path d="M4.5 7V5a3.5 3.5 0 0 1 7 0v2H13v8H3V7zm1.6 0h3.8V5a1.9 1.9 0 0 0-3.8 0z" /></svg>;

/** writes one field of the form; hero, ban and item fields only take names from their list */
function setField(F: Form, el: HTMLInputElement | HTMLSelectElement) {
  const path = el.dataset.f!.split('.');
  let o = (path[0] === 'bans' ? F.bans : F.players) as unknown as Record<string, unknown>;
  const keys = path[0] === 'bans' ? path.slice(1) : path;
  for (let i = 0; i < keys.length - 1; i++) o = o[keys[i]!] as Record<string, unknown>;
  const last = keys[keys.length - 1]!;
  const list = el instanceof HTMLInputElement ? el.list : null;
  if (list) { const v = el.value.trim(), hit = [...list.options].map(x => x.value).find(x => x.toLowerCase() === v.toLowerCase());
    if (v && !hit && list.options.length) { toast(`"${v}" is not in the ${list.id === 'dlItem' ? 'item' : 'hero'} list`); el.value = (o[last] as string) || ''; return; }
    el.value = (o[last] = hit || v) as string; el.title = el.value; bump(); return; }
  o[last] = ['k', 'd', 'a', 'gold'].includes(last) ? (parseInt(el.value) || 0) : last === 'score' ? (parseFloat(el.value) || 0) : el.value;
}

export function ManualPage() {
  useS();
  const [swaps, setSwaps] = useState(0);
  const F = S.form as Form | null;
  if (!F) return <><h2>Add result manually</h2><div className="box empty">Create a match first.<br /><br /><button className="btn pri" onClick={() => go('newmatch')}>+ New match</button></div></>;
  const edit = F.from === 'game';
  const commit = (e: { target: HTMLInputElement | HTMLSelectElement }) => setField(F, e.target);
  const row = (sd: Side, p: Player, i: number) => <tr key={i}>
    <td className="role"><select className="field sm" data-f={`${sd}.${i}.role`} defaultValue={p.role} onChange={commit}><RoleOptions /></select></td>
    <td><ChangeInput className="field sm" data-f={`${sd}.${i}.name`} defaultValue={p.name} style={{ width: 110 }} onCommit={commit} /></td>
    <td><span className="pickf"><span data-ic=""><Hc name={p.hero} cls="sm" /></span><ChangeInput className="field sm" data-f={`${sd}.${i}.hero`} list="dlHero" defaultValue={p.hero} placeholder="Search hero" autoComplete="off" onCommit={commit} /></span></td>
    <td className="k"><ChangeInput className="field sm" data-f={`${sd}.${i}.k`} defaultValue={p.k} onCommit={commit} /></td><td className="k"><ChangeInput className="field sm" data-f={`${sd}.${i}.d`} defaultValue={p.d} onCommit={commit} /></td><td className="k"><ChangeInput className="field sm" data-f={`${sd}.${i}.a`} defaultValue={p.a} onCommit={commit} /></td>
    <td className="g"><ChangeInput className="field sm" data-f={`${sd}.${i}.gold`} defaultValue={p.gold} onCommit={commit} /></td><td className="k"><ChangeInput className="field sm" data-f={`${sd}.${i}.score`} defaultValue={p.score} onCommit={commit} /></td>
    <td><select className="field sm" data-f={`${sd}.${i}.spell`} defaultValue={p.spell} onChange={commit}><Options list={SPELLS} blank="—" /></select></td>
    <td><select className="field sm" data-f={`${sd}.${i}.ench`} defaultValue={p.ench} onChange={commit}><Options list={ENCH} blank="—" /></select></td>
    <td><div className="items">{p.items.map((it, j) => <ChangeInput key={j} className="field sm" data-f={`${sd}.${i}.items.${j}`} list="dlItem" defaultValue={it} placeholder={`Item ${j + 1}`} autoComplete="off" title={it} onCommit={commit} />)}</div></td></tr>;
  const sideBox = (sd: Side) => <div className="box" style={{ overflow: 'auto' }}><div className="row" style={{ justifyContent: 'space-between' }}><h3 className={sd === 'blue' ? 'tblue' : 'tred'} style={{ margin: 0 }}>{`${sd} · ${F[sd]}`}</h3>
      <div className="bans"><span className="sub">Bans</span>{F.bans[sd].map((b, j) => <span key={j} className="pickf"><span data-ic=""><Hc name={b} cls="sm ban" /></span><ChangeInput className="field sm" data-f={`bans.${sd}.${j}`} list="dlHero" defaultValue={b} placeholder={`Ban ${j + 1}`} autoComplete="off" onCommit={commit} /></span>)}</div></div>
    <table className="ptable" style={{ marginTop: 10 }}><tbody><tr><th>Role</th><th>Name</th><th>Hero</th><th>K</th><th>D</th><th>A</th><th>Gold</th><th>Score</th><th>Spell</th><th>Ench.</th><th>Items</th></tr>{F.players[sd].map((p, i) => row(sd, p, i))}</tbody></table></div>;
  const m = ser(F.sid);
  const swap = () => { [F.blue, F.red] = [F.red, F.blue]; [F.players.blue, F.players.red] = [F.players.red, F.players.blue]; [F.bans.blue, F.bans.red] = [F.bans.red, F.bans.blue]; setSwaps(x => x + 1); render(); };
  const save = () => {
    if (!F.win) return toast('Choose the winner');
    const { from, gameId, ...g } = F; g.edited = true;
    if (from === 'game') { const i = D().games.findIndex(x => x.id === gameId); D().games[i] = { ...g, id: gameId! }; toast('Game updated – marked "edited by hand"'); go('game', gameId); }
    else { const open = g.win && gamesOf(g.sid).find(x => !x.win); if (open) { Object.assign(open, g, { id: open.id }); } else { g.id = 'g' + (++D().gid); D().games.push(g as unknown as Game); } toast(`Game ${g.n} saved`); go('matchdetail', g.sid); }
  };
  return <div className="mform" key={formKey(F) + '.' + swaps}><h2>{edit ? 'Edit all fields' : 'Add result manually'}</h2>
    <div className="box" style={{ marginBottom: 16 }}><div className="row" style={{ gap: 20, alignItems: 'flex-end' }}>
      {edit ? <div className="lbl" title="This game belongs to this match. It cannot be moved.">Match<span className="locked"><Lock />{m ? `${m.a} vs ${m.b} · BO${m.bo}` : '—'}</span></div>
        : <label className="lbl">Match<select className="field sm" id="mfS" defaultValue={F.sid} onChange={e => openManual(null, e.target.value)}>{D().series.map(x => <option key={x.id} value={x.id}>{`${x.a} vs ${x.b} · BO${x.bo}`}</option>)}</select></label>}
      <div className="lbl" title="Numbered automatically">Game<span className="locked"><Lock />{F.n}</span></div>
      <div className="lbl">Sides<div className="sides" style={{ width: 300 }}><div className="side-b">{`BLUE ${F.blue}`}</div><button className="btn sm" id="mfSwap" title="Swap everything" onClick={swap}>⇄</button><div className="side-r">{`RED ${F.red}`}</div></div></div>
      {edit ? <>
        <div className="lbl" title="Read from the game. It cannot be changed here.">Winner<span className="locked"><Lock />{F.win || '—'}</span></div>
        <div className="lbl" title="Read from the game. It cannot be changed here.">Duration<span className="locked"><Lock />{F.dur}</span></div></>
        : <>
        <label className="lbl">Winner<select className="field sm" id="mfW" defaultValue={F.win} onChange={e => { F.win = e.target.value; }}><Options list={[F.blue, F.red]} blank="Choose…" /></select></label>
        <label className="lbl">Duration<ChangeInput className="field sm" id="mfD" defaultValue={F.dur} style={{ width: 70 }} onCommit={e => { F.dur = e.target.value; }} /></label></>}
      <label className="lbl">Date<ChangeInput type="date" className="field sm" id="mfDate" defaultValue={F.date} onCommit={e => { F.date = e.target.value; }} /></label>
    </div></div>
    <div className="grid">{sideBox('blue')}{sideBox('red')}</div>
    <div className="savebar dirty"><span className="sbt">{edit ? 'Changes mark this game "edited by hand"' : 'Not saved yet'}</span><button className="btn ghost sm" id="mfCancel" onClick={() => edit ? go('game', F.gameId) : go('match')}>Cancel</button><button className="btn pri sm" id="mfSave" onClick={save}>Save game</button></div>
    <datalist id="dlHero">{(HEROES as string[]).map(h => <option key={h} value={h} />)}</datalist><datalist id="dlItem">{(ITEMS as string[]).map(h => <option key={h} value={h} />)}</datalist></div>;
}
