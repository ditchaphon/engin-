// Overlay Studio: how legacy.js (the editor's state and tools) and the React panels (panels.tsx) talk.
// legacy.js keeps the state (S, UI, V, T, ...) and puts what the panels read into `lib` when it loads.
// To draw a panel again it calls redraw('tree') (or 'ins', 'pages', ...): that panel is built again from
// the state, like the innerHTML it replaced, and the DOM is up to date when redraw() returns.
import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';

/* eslint-disable @typescript-eslint/no-explicit-any */
/** State and helpers of legacy.js that the panels read (filled in by legacy.js when it loads). */
export const lib: Record<string, any> = {};

const gens: Record<string, number> = {};
const subs = new Set<() => void>();
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

/** Draw these panels again now. */
export function redraw(...keys: string[]) {
  keys.forEach(k => { gens[k] = (gens[k] || 0) + 1; });
  flushSync(() => subs.forEach(f => f()));
}
/** How many times redraw(k) ran: use it as the key of the panel's content, so the content is built fresh each time. */
export const useGen = (k: string) => useSyncExternalStore(subscribe, () => gens[k] || 0);

/** What the menus, toast, dialogs, colour pop-up and rename boxes show (changed by legacy.js, drawn by overlays.tsx). */
export interface MenuItem { hr?: boolean; c?: string; label?: string; kbd?: string; dis?: boolean }
export interface Dlg { id: number; kind: 'keys' | 'quick' | 'canvas' | 'tpl' | 'confirm'; start?: boolean; title?: string; text?: string; ok?: string; act?: () => void }
export interface CpOpt { anchor: HTMLElement; hex: string; alpha: number; change: (hex: string, a: number) => void; done?: () => void }
export const ui = {
  menu: { open: false, k: undefined as string | undefined, items: [] as MenuItem[], x: undefined as number | undefined, y: undefined as number | undefined, tm: '' as string, tmTouched: false },
  toast: { msg: '', act: null as null | (() => void), on: false, pe: false, shown: false, n: 0 },
  dlgs: [] as Dlg[],
  cpop: null as CpOpt | null,
  ren: null as null | { kind: 'page' | 'layer'; id: string; fresh?: boolean },
};
