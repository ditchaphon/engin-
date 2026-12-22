// Tournament Manager state. `S` is the one state object of the app (it was `const S = {` in index.html).
// Code changes S, then calls render() (legacy.js), which calls bump(): React then draws the shell and the
// pages that are React components from S. Pages not converted yet still draw themselves into #page.
import { useSyncExternalStore } from 'react';

export interface Member { ign: string; name: string; squad?: string; role: string; photo: string; [k: string]: unknown }
export interface Team { tag: string; id?: string; name: string; color: string; logo?: string; logoPath?: string; removed?: boolean; members: Member[]; _idT?: boolean; [k: string]: unknown }
export interface Series { id: string; a: string; b: string; bo: number; date?: string; removed?: boolean; [k: string]: unknown }
export interface Player { role: string; name: string; hero: string; k: number; d: number; a: number; gold: number; score: number; spell?: string; ench?: string; items: string[] }
export type Side = 'blue' | 'red';
export interface Game { id: string; sid: string; n: number; blue: string; red: string; win?: string; dur?: string; date?: string; edited?: boolean; bans: Record<Side, string[]>; players: Record<Side, Player[]>; [k: string]: unknown }
export interface TourDb { teams: Team[]; series: Series[]; games: Game[]; gid: number }
export interface Tour { id: string; name: string; start?: string; end?: string; logo?: string; folder?: string; db: TourDb; real?: boolean; sample?: boolean; [k: string]: unknown }
export interface Live { blue: string; red: string; n: number; [k: string]: unknown }
export interface TMState {
  sim: Record<string, unknown>; tsaveErr: unknown;
  tours: Tour[]; loading: boolean; loadError: string;
  tour: Tour | null; page: string; detail: unknown; setup: unknown; live: Live | null; autosaves: Record<string, unknown>;
  ovOpen: string; detOpen: string; stingerFile: string;
  txScenes: Record<string, { kind: string; [k: string]: unknown }>;   // per-scene transition overrides, by scene name
  paths: { det: string; heroes: string; tours: string };
  cout: { on: boolean; mode: string; display: number; bg: string; w: number; h: number };
  testData: boolean;   // Test data: the made-up game goes on air while ROV Detect sends nothing (off at every start)   // clean output window that OBS captures
  ui: { tq?: string; [k: string]: unknown };
  [k: string]: unknown;
}

export const S: TMState = {
  sim: (() => { try { return JSON.parse(localStorage.getItem('nrelSim') || '{}'); } catch { return {}; } })(), tsaveErr: null,
  tours: [], loading: true, loadError: '',
  tour: null, page: 'tours', detail: null, setup: null, live: null, autosaves: {},
  ovOpen: 'Default', detOpen: 'project.json', stingerFile: 'stinger_nrel.webm',
  txScenes: (() => { try { return JSON.parse(localStorage.getItem('nrelTxScenes') || '{}'); } catch { return {}; } })(),
  paths: { det: '', heroes: '', tours: 'Documents\\NREL Tournaments' },   // found by the app itself; asked for only when missing
  cout: { on: false, mode: 'full', display: 1, bg: 'black', w: 1920, h: 1080 },
  testData: false,
  ui: { dashTab: 'team', q: '', heroSort: { key: 'p', dir: -1 }, heroFull: false, showRemoved: false, showRemovedTeams: false,
    gf: { team: '', pick: '', pickSide: '', ban: '', banSide: '', from: '', to: '', dateMode: '', order: 'new', page: 0 }, member: 0, assetSel: 0, ovBundle: 0, replaceSame: true },
};

let version = 0;
const subs = new Set<() => void>();
let flush: ((fn: () => void) => void) | null = null;
/** main.tsx passes React's flushSync, so the DOM is up to date when bump() returns (legacy code reads it right after). */
export const setFlush = (f: (fn: () => void) => void) => { flush = f; };
/** S changed: draw again now. */
export function bump() { version++; const run = () => subs.forEach(f => f()); if (flush) flush(run); else run(); }
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
/** Re-render this component whenever S changes. */
export const useS = () => { useSyncExternalStore(subscribe, () => version); return S; };

/** Functions of legacy.js that React components call. legacy.js fills this in when it loads. */
export interface PopItem { label: string; icon?: string; danger?: boolean; sep?: boolean; hint?: string; run: () => void }
export interface ChooseOpts { kind: 'folder' | 'file'; title: string; hint?: string; start?: string; ext?: string; needTour?: boolean; browse?: boolean }
export interface Lib {
  go(page: string, detail?: unknown): void;
  render(): void;
  toast(msg: string): void;
  confirmBox(title: string, html: string, okLabel: string, onOk: () => void, danger?: boolean): void;
  pop(anchor: HTMLElement, items: PopItem[], o?: { right?: boolean; focus?: boolean }): void;
  closePop(): void;
  popAnchor(): HTMLElement | null;
  choosePath(o: ChooseOpts): Promise<string>;
  setSim(k: string, v: unknown): void;
  openTour(i: number): void;
  tourForm(t: Tour | null): void;
  revealFolder(dir: string): void;
  addExisting(): void;
  allTours(): void;
  goBack(): void;
  openOverlay(): void;
  needDetect(then: () => void): void;
  esc(s: unknown): string;
  closeModal(): void;
}
export const lib = {} as Lib;
