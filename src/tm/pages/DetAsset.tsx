// Detection asset: picture bundles that Detection compares against (SYSTEM-DOC 4.6). It was PAGES.detasset.
import type { MouseEvent } from 'react';
import { S, useS } from '../store';
import { DET_GROUPS, DET_ROOT, detSave, detAddPic, detDelPic, dupesOf, shortFolder, render, toast, pop, confirmBox, esc, choosePath, pickImage } from '../legacy.js';
import { Options, SyncInput, objKey } from '../ui';
import { ProfileBar } from './AssetBar';

interface Pic { name: string; src: string; folder: string; file?: string }
interface Group { name: string; id: string; type: string; size: string; empty: string; folders: string[]; pics: Pic[]; [k: string]: unknown }

export function DetAssetPage() {
  useS();
  const groups = DET_GROUPS as Group[], u = S.ui as Record<string, any>;
  const g = groups[u.assetSel] || groups[0]!, flt: string = u.picFolder && g.folders.includes(u.picFolder) ? u.picFolder : '', q = (u.picQ || '').trim().toLowerCase();
  const dup: Map<number, string> = g.type === 'pictures' ? dupesOf(g.pics) : new Map();
  const shown = g.pics.map((p, i) => [p, i] as const).filter(([p]) => (!flt || p.folder === flt) && (!q || p.name.toLowerCase().includes(q)) && (!u.picDup || dup.has(g.pics.indexOf(p))));
  const cnt = (f: string) => g.pics.filter(p => p.folder === f).length;
  const saved = () => detSave(), real = !!DET_ROOT;
  const more = (e: MouseEvent<HTMLButtonElement>, i: number) => { e.stopPropagation(); const x = groups[i]!;
    pop(e.currentTarget, [{ label: 'Duplicate bundle', run: () => { groups.splice(i + 1, 0, { ...x, name: x.name + ' copy', id: x.id + '_copy', folders: [...x.folders], pics: x.pics.map(p => ({ ...p })) }); u.assetSel = i + 1; render(); saved(); toast('Bundle duplicated'); } },
      { label: 'Delete bundle', danger: true, sep: true, run: () => confirmBox('Delete bundle?', `<b>${esc(x.name)}</b> and its settings leave the profile. Picture files stay on disk.`, 'Delete', () => { groups.splice(i, 1); u.assetSel = 0; render(); saved(); toast('Bundle deleted'); }) }]); };
  const setG = (k: string) => (e: { target: { value: string } }) => { g[k] = e.target.value; render(); saved(); };
  const gk = objKey(g);
  const tabs = groups.map((x, i) => <div key={objKey(x)} className={`aopt-w ${i === u.assetSel ? 'on' : ''}`}><button className={`aopt ${i === u.assetSel ? 'on' : ''}`} data-ag={i} onClick={() => { u.assetSel = i; u.picFolder = ''; u.picQ = ''; u.picDup = false; render(); }}>{x.name}<small>{x.pics.length}</small></button><button className="aopt-m" data-agm={i} aria-label={`More for ${x.name}`} aria-haspopup="menu" onClick={e => more(e, i)}>···</button></div>);
  const addFolder = async () => { const pth = await choosePath({ kind: 'folder', title: 'Add a picture folder', hint: 'Every picture inside becomes a name Detection can find. The file name is the name.' }); if (!pth) return; g.folders.push(pth); render(); saved(); };
  const rmFolder = (i: number) => { const f = g.folders[i]!; confirmBox('Remove folder?', `<b>${esc(f)}</b> is no longer read for this bundle. Its files stay on disk.`, 'Remove', () => { g.folders.splice(i, 1); g.pics = g.pics.filter(p => p.folder !== f); render(); saved(); }); };
  const addPic = () => pickImage((url: string, name: string) => detAddPic(g, url, name.replace(/\.[^.]+$/, '')));
  const delPic = (i: number) => confirmBox('Delete picture?', `<b>${esc(g.pics[i]!.name)}</b> is deleted from the bundle folder${real ? '. A copy goes to ROV Detect’s backup folder' : ''}.`, 'Delete', () => detDelPic(g, i));
  const newBundle = () => { let n = groups.length; while (groups.some(x => x.id === 'bundle' + n)) n++; groups.push({ name: 'New bundle', id: 'bundle' + n, type: 'pictures', size: '32 × 32', empty: '', folders: [], pics: [] }); u.assetSel = groups.length - 1; render(); saved(); };
  return <>
    <h2>Detection asset</h2>
    {real ? <p className="sub" id="detSrc" title={DET_ROOT}>{`ROV Detect · ${DET_ROOT}. Changes are saved into its profile; reopen the profile in ROV Detect to use them.`}</p>
      : <p className="sub" id="detSrc"><span className="chip warn"><i />ROV Detect not found</span>{' Sample bundles. Changes are not saved. Set ROV_DETECT to the ROV Detect folder (the one with config and rovdetect.exe).'}</p>}
    <ProfileBar kind="det" tabs={tabs} newId="agNew" onNew={newBundle} />
    <div className="assets">
      <div className="grid">
        <div className="box">
          <div className="bh"><label className="lbl bname">Bundle name<SyncInput key={gk + 'n'} className="field" data-g="name" value={g.name} onCommit={setG('name')} /></label><span className="saved" id="sv">Saved ✓</span></div>
          <details className="adv" open={!!u.advOpen} onToggle={e => { u.advOpen = e.currentTarget.open; }}><summary>Advanced <span className="sub">{`${g.id} · ${g.type} · ${g.size}${g.empty ? ' · empty: ' + g.empty : ''}`}</span></summary>
            <div className="form">
              <label className="lbl">ID<span className="hint">The key Detection uses</span><SyncInput key={gk + 'i'} className="field" data-g="id" value={g.id} onCommit={setG('id')} /></label>
              <label className="lbl">Type<span className="hint">Pictures or a digit font</span><select className="field" data-g="type" value={g.type} onChange={setG('type')}><Options list={['pictures', 'digit font']} /></select></label>
              <label className="lbl">Compare size<span className="hint">Pictures are shrunk to this</span><SyncInput key={gk + 's'} className="field" data-g="size" value={g.size} onCommit={setG('size')} /></label>
              <label className="lbl">Empty-slot names<span className="hint">Names that mean "nothing here"</span><SyncInput key={gk + 'e'} className="field" data-g="empty" value={g.empty} placeholder="e.g. None, Empty" onCommit={setG('empty')} /></label></div></details>
          <div className="row" style={{ justifyContent: 'space-between', margin: '18px 0 8px' }}><h3 style={{ margin: 0 }}>Folders</h3><button className="btn ghost sm" id="fAdd" onClick={addFolder}>+ Add folder</button></div>
          <div className="folders">{g.folders.length ? g.folders.map((f, i) => <div key={i} className="folder"><svg viewBox="0 0 16 16" fill="currentColor" className="fic"><path d="M1 3h5l2 2h7v8H1z" /></svg><span title={f}><b>{shortFolder(f)}</b> <em>{f}</em></span><small>{`${cnt(f)} pictures`}</small>
            <button className="btn txt fa" data-fo={i} onClick={() => toast('Opens ' + g.folders[i])}>Open</button><button className="btn txt fa dngt" data-fr={i} onClick={() => rmFolder(i)}>Remove</button></div>)
            : <p className="sub" style={{ margin: 0 }}>No folders yet. Add the folder with this bundle's pictures.</p>}</div>
        </div>
        <div className="box">
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 12, gap: 10 }}><h3 style={{ margin: 0 }}>{`Pictures · ${g.pics.length}`}</h3>
            <span className="row" style={{ gap: 8 }}><input className="field sm" id="picQ" placeholder="Search pictures" value={u.picQ || ''} style={{ width: 200 }} onChange={e => { u.picQ = e.target.value; render(); }} /><button className="btn sm" id="picAdd" onClick={addPic}>+ Add pictures</button></span></div>
          {g.folders.length > 1 || dup.size ? <div className="ftabs">{g.folders.length > 1 ? <><button className={!flt ? 'on' : ''} data-pf="" onClick={() => { u.picFolder = ''; render(); }}>All <small>{g.pics.length}</small></button>{g.folders.map(f => <button key={f} className={flt === f ? 'on' : ''} data-pf={f} onClick={() => { u.picFolder = f; render(); }}>{shortFolder(f) + ' '}<small>{cnt(f)}</small></button>)}</> : null}
            {dup.size ? <button className={`dupf ${u.picDup ? 'on' : ''}`} id="picDup" onClick={() => { u.picDup = !u.picDup; render(); }}>{`⚠ ${dup.size} may be duplicates`}</button> : null}</div> : null}
          {shown.length ? <div className="pics">{shown.map(([p, i]) => <div key={i} className={`pic ${dup.has(i) ? 'dupe' : ''}`} title={`${p.name}${dup.has(i) ? ' – close to “' + dup.get(i) + '”' : ''}`}>{dup.has(i) ? <b className="dtag">⚠</b> : null}
            {p.src ? <span className="hc pic" style={{ backgroundImage: `url('${p.src}')`, width: 44, height: 44 }} /> : <span className="item" style={{ fontSize: 12 }}>{p.name}</span>}<span className="pn">{p.name}</span><button className="x" data-pd={i} aria-label={`Delete ${p.name}`} onClick={() => delPic(i)}>×</button></div>)}</div>
            : <p className="sub" style={{ margin: '10px 0' }}>No pictures match.</p>}
        </div>
      </div>
    </div>
  </>;
}
