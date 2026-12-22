// Types for the public part of renderer.js (the file itself is plain JavaScript shared with other systems).
export interface OverlayPage { id: string; name?: string; dur?: number; els: unknown[] }
export interface OverlayLayout { width?: number; height?: number; pages: OverlayPage[]; [k: string]: unknown }
export interface ShowOptions { animate?: boolean }
export interface OverlayPlayer {
  setLayout(layout: OverlayLayout): OverlayPlayer;
  setSnapshot(snapshot: unknown): OverlayPlayer;
  setData(flat: Record<string, unknown>): OverlayPlayer;
  pages(): OverlayPage[];
  show(page: string | undefined, opts?: ShowOptions): boolean;
  hide(opts?: ShowOptions): OverlayPlayer;
  /** after hide(): how long the "when scene ends" events play, in ms (0 = hidden at once) */
  outMs: number;
  fit(): void;
  element: HTMLElement;
}
export const OverlayRenderer: {
  VERSION: string;
  createPlayer(host: HTMLElement, opts?: { noResize?: boolean }): OverlayPlayer;
  fromSnapshot(snapshot: unknown): Record<string, string>;
  setAssets(heroes?: unknown, items?: unknown): void;
  [k: string]: unknown;
};
