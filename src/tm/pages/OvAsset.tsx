// Overlays asset: hero and item bundles with pictures and videos for Overlay Studio (SYSTEM-DOC 4.7). It was PAGES.ovasset.
import type { MouseEvent } from 'react';
import { S, useS } from '../store';
import { OV_BUNDLES, normName, clipName, flashSaved, render, toast, pop, confirmBox, esc, pickImage, videoPicker, videoPreview, openOvImport } from '../legacy.js';
import { Hc, Itm, SyncInput, objKey } from '../ui';
import { ProfileBar } from './AssetBar';

interface Entry { key: string; label: string; image: string; video: string; src?: string; [k: string]: unknown }
interface Bundle { name: string; kind: string; entries: Entry[] }

export function OvAssetPage() {
  useS();
  const bundles = OV_BUNDLES as Bundle[], u = S.ui as Record<string, any>;
  const b = bundles[u.ovBundle] || bundles[0]!, q = (u.ovQ || '').trim().toLowerCase(), f: string = u.ovF || '', view: string = u.ovView || 'list';
  const fm = !!S.sim.fileMissing;
  const isCard = b.name === 'Hero cards', noImg = b.entries.filter(e => !e.image).length, noVid = b.entries.filter(e => !e.video).length;
  const rows = b.entries.map((e, i) => [e, i] as const).filter(([e, i]) => (!q || (e.label + ' ' + e.key).toLowerCase().includes(q)) && (f !== 'img' || !e.image) && (f !== 'vid' || !e.video) && (f !== 'miss' || (fm && ((e.image && i % 29 === 4) || (e.video && i % 2 === 0)))));
  const mPic = (e: Entry, i: number) => !!(fm && e.image && i % 29 === 4), mVid = (e: Entry, i: number) => !!(fm && e.video && i % 2 === 0);
  const nMiss = fm ? b.entries.filter((e, i) => mPic(e, i) || mVid(e, i)).length : 0;
  const saved = () => flashSaved();
  const what = b.kind === 'items' ? 'item' : 'hero';
  const setPic = (i: number) => pickImage((url: string, name: string) => { const e = b.entries[i]!; e.image = 'assets/' + name; e.src = url; render(); saved(); });
  // the thumbnail's picture, for the video dialogs (without the ▶ badge)
  const picOf = (i: number) => { const el = document.querySelector(`[data-oi="${i}"]`); if (!el) return ''; const c = el.cloneNode(true) as HTMLElement; c.querySelector('.vbadge')?.remove(); return c.innerHTML; };
  const thumb = (e: Entry, i: number) => mPic(e, i)
    ? <button className={`ovth miss ${isCard ? 'card' : ''}`} data-oi={i} title={`File not found: ${e.image} · click to choose another`} onClick={() => setPic(i)}>!</button>
    : <button className={`ovth ${isCard ? 'card' : ''} ${e.image ? '' : 'empty'}`} data-oi={i} title={e.image ? e.image + ' · click to change' : 'Choose a picture'} onClick={() => setPic(i)}>{e.video ? <i className="vbadge" title="Has a video">▶</i> : null}
      {!e.image ? <span>+</span> : e.src ? <span className="hc pic" style={{ backgroundImage: `url('${e.src}')` }} /> : b.kind === 'items' ? <Itm n={e.label} /> : <Hc name={e.key} kind={isCard ? 'card' : 'icon'} />}</button>;
  const vidMenu = (ev: MouseEvent<HTMLButtonElement>, i: number) => { ev.stopPropagation(); const e = b.entries[i]!, pic = picOf(i);
    pop(ev.currentTarget, [{ label: 'Play preview', run: () => videoPreview(e, pic, isCard) },
      { label: 'Replace…', run: () => videoPicker(e, () => { render(); saved(); toast('Video replaced'); }, pic, isCard, b.entries) },
      { label: 'Remove video', danger: true, sep: true, run: () => { e.video = ''; render(); saved(); toast('Video removed'); } }]); };
  const vid = (e: Entry, i: number) => e.video
    ? <button className={`vchip ${mVid(e, i) ? 'miss' : ''}`} data-ovm={i} title={mVid(e, i) ? 'File not found: ' + e.video + ' · click to replace' : clipName(e.video) + ' · click for options'} aria-haspopup="menu" onClick={ev => vidMenu(ev, i)}>{`${mVid(e, i) ? '!' : '▶'} `}<span>{clipName(e.video)}</span> ▾</button>
    : <button className="btn txt vadd" data-ov={i} onClick={() => videoPicker(b.entries[i], () => { render(); saved(); toast('Video added'); }, picOf(i), isCard, b.entries)}>+ Video</button>;
  const keyDiff = (e: Entry) => e.key && e.key !== e.label && normName(e.key) !== normName(e.label);
  const setE = (i: number, k: 'label' | 'key') => (ev: { target: HTMLInputElement }) => { const e = b.entries[i]!; e[k] = ev.target.value.trim(); if (k === 'label' && !e.key) e.key = e.label; if (k === 'key' && !e.key) e.key = e.label; render(); saved(); };
  const rm = (i: number) => { const e = b.entries[i]!; confirmBox('Remove entry?', `<b>${esc(e.label || e.key || 'This entry')}</b> leaves the bundle. Its files stay on disk.`, 'Remove', () => { b.entries.splice(i, 1); render(); saved(); }); };
  const more = (ev: MouseEvent<HTMLButtonElement>, i: number) => { ev.stopPropagation(); const bb = bundles[i]!;
    pop(ev.currentTarget, [{ label: 'Duplicate bundle', run: () => { bundles.splice(i + 1, 0, { ...JSON.parse(JSON.stringify(bb)), name: bb.name + ' copy' }); u.ovBundle = i + 1; render(); toast('Duplicated – media copied into its own folder'); } },
      { label: 'Delete bundle', danger: true, sep: true, run: () => confirmBox('Delete bundle?', `<b>${esc(bb.name)}</b> leaves the profile. Its media files stay on disk.`, 'Delete', () => { bundles.splice(i, 1); u.ovBundle = 0; render(); toast('Bundle deleted'); }) }]); };
  const newBundle = () => { bundles.push({ name: 'New bundle', kind: 'heroes', entries: [] }); u.ovBundle = bundles.length - 1; render(); document.querySelector<HTMLInputElement>('#obName')!.select(); };
  const addEntry = () => { b.entries.unshift({ key: '', label: '', image: '', video: '' }); u.ovQ = ''; u.ovF = ''; u.ovView = 'list'; render(); document.querySelector<HTMLInputElement>('[data-oe="0.label"]')!.focus(); };
  const tabs = bundles.map((x, i) => <div key={objKey(x)} className={`aopt-w ${i === u.ovBundle ? 'on' : ''}`}><button className={`aopt ${i === u.ovBundle ? 'on' : ''}`} data-ob={i} onClick={() => { u.ovBundle = i; u.ovQ = ''; u.ovF = ''; render(); }}>{x.name}<small>{x.entries.length}</small></button><button className="aopt-m" data-obm={i} aria-label={`More for ${x.name}`} aria-haspopup="menu" onClick={e => more(e, i)}>···</button></div>);
  const filt = (v: string) => () => { u.ovF = v; render(); };
  return <>
    <h2>Overlays asset</h2>
    <ProfileBar kind="ov" tabs={tabs} newId="obNew" onNew={newBundle} />
    <div className="assets">
      <div className="box">
        <div className="bh"><label className="lbl bname">Bundle name<SyncInput key={objKey(b)} className="field" id="obName" value={b.name} onCommit={e => { b.name = e.target.value.trim() || b.name; render(); saved(); }} /></label><span className="tag" style={{ marginBottom: 9 }}>{b.kind}</span><span className="saved" id="sv" style={{ marginBottom: 10 }}>Saved ✓</span></div>
        <div className="ovtool">
          <input className="field sm" id="ovQ" placeholder={`Search ${b.kind}`} value={u.ovQ || ''} style={{ width: 220 }} onChange={e => { u.ovQ = e.target.value; render(); }} />
          <div className="ftabs" style={{ margin: 0 }}><button className={!f ? 'on' : ''} data-of="" onClick={filt('')}>All <small>{b.entries.length}</small></button>{noImg ? <button className={f === 'img' ? 'on' : ''} data-of="img" onClick={filt('img')}>No image <small>{noImg}</small></button> : null}<button className={f === 'vid' ? 'on' : ''} data-of="vid" onClick={filt('vid')}>No video <small>{noVid}</small></button>{nMiss ? <button className={`missf ${f === 'miss' ? 'on' : ''}`} data-of="miss" title="Files that were moved, renamed or deleted" onClick={filt('miss')}>⚠ Missing files <small>{nMiss}</small></button> : null}</div>
          <span style={{ flex: 1 }} />
          <div className="seg"><button data-ovv="list" className={view === 'list' ? 'on' : ''} title="List" onClick={() => { u.ovView = 'list'; render(); }}>☰ List</button><button data-ovv="grid" className={view === 'grid' ? 'on' : ''} title="Grid" onClick={() => { u.ovView = 'grid'; render(); }}>▦ Grid</button></div>
          <button className="btn ghost sm" id="oeAdd" title={`Add one ${what} by hand`} onClick={addEntry}>{`+ Add ${what}`}</button><button className="btn pri sm" id="oeImp" title="Pictures and videos from a folder: matches are updated, new names become new entries" onClick={() => openOvImport(b)}>Import…</button></div>
        {!b.entries.length ? <button className="ovempty" id="oeEmpty" onClick={() => openOvImport(b)}><b>Import a folder</b><span>{`Pictures and videos in it become ${b.kind === 'items' ? 'items' : 'heroes'}, named after their files: Aleister.png and aleister_pick.webm go to one hero.`}</span><i className="btn pri sm">Import…</i></button>
          : !rows.length ? <p className="sub" style={{ margin: '16px 0' }}>{b.entries.length ? 'Nothing matches.' : ''}</p>
          : view === 'grid' ? <div className="ovgrid">{rows.map(([e, i]) => <div key={objKey(e)} className="ovcard">{thumb(e, i)}<SyncInput className="ovname" data-oe={`${i}.label`} value={e.label} aria-label="Name" onCommit={setE(i, 'label')} />{keyDiff(e) ? <small className="okey diff" title="Detect finds it as this">{e.key}</small> : null}<div className="ovc-f">{vid(e, i)}<button className="x" data-orm={i} aria-label={`Remove ${e.label}`} onClick={() => rm(i)}>×</button></div></div>)}</div>
          : <table className="ovt"><tbody><tr><th style={{ width: isCard ? 52 : 60 }}>Picture</th><th>Name</th><th>Video</th><th /></tr>
            {rows.map(([e, i]) => <tr key={objKey(e)}><td>{thumb(e, i)}</td>
              <td><SyncInput className="field sm" data-oe={`${i}.label`} value={e.label} style={{ width: '100%', maxWidth: 280, minWidth: 110 }} aria-label="Name" onCommit={setE(i, 'label')} />
                <label className={`okey ${keyDiff(e) ? 'diff' : ''}`}>Detected as <SyncInput data-oe={`${i}.key`} value={e.key} aria-label="Detected key" placeholder="same as name" onCommit={setE(i, 'key')} /></label></td>
              <td>{vid(e, i)}</td><td style={{ textAlign: 'right' }}><button className="rmx" data-orm={i} aria-label={`Remove ${e.label || 'entry'}`} title="Remove from bundle" onClick={() => rm(i)}>×</button></td></tr>)}</tbody></table>}
      </div>
    </div>
  </>;
}
