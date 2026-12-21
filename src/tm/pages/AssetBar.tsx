// The profile bar on top of both asset pages (profileBar / wireProfile in the old code).
import type { ReactNode } from 'react';
import { S } from '../store';
import { DET_PROFILES, OV_PROFILES, render, toast } from '../legacy.js';
import { Options } from '../ui';

export function ProfileBar({ kind, tabs, newId, onNew }: { kind: 'det' | 'ov'; tabs: ReactNode; newId: string; onNew: () => void }) {
  const isDet = kind === 'det', tour = S.tour!, cur = (isDet ? tour.detProfile : tour.ovProfile) as string, list: string[] = isDet ? DET_PROFILES : OV_PROFILES, open = isDet ? S.detOpen : S.ovOpen;
  const pick = (v: string) => { if (v === '__folder') { toast('Opens the profiles folder'); render(); return; } if (isDet) { tour.detProfile = v; S.detOpen = v; } else { tour.ovProfile = v; S.ovOpen = v; } toast('Profile switched – the open app reloads'); render(); };
  const useOpen = () => { if (isDet) tour.detProfile = S.detOpen; else tour.ovProfile = S.ovOpen; render(); toast('Using the open profile'); };
  return <div className="box abar"><span className="abar-p"><b>{`${isDet ? 'DETECTION' : 'OVERLAY STUDIO'} PROFILE`}</b>
    <select className="field sm" id="profSel" style={{ width: 200 }} value={cur} onChange={e => pick(e.target.value)}><Options list={list} /><option disabled>──────────</option><option value="__folder">Open profiles folder…</option></select></span><span className="abar-sep" />
    <div className="alist">{tabs}</div><button className="btn ghost sm" id={newId} onClick={onNew}>+ New bundle</button>
    <span style={{ flex: 1 }} />{open === cur ? null : <><span className="chip warn"><i />{`${isDet ? 'Detection' : 'Overlay Studio'} has ${open} open`}</span><button className="btn ghost sm" id="profOpen" onClick={useOpen}>{`Use ${open}`}</button></>}</div>;
}
