// Types for the public part of renderer.js (the file itself is plain JavaScript shared with other systems).
export interface OverlayPage { id: string; name?: string; dur?: number; els: unknown[] }
export interface OverlayLayout { width?: number; height?: number; pages: OverlayPage[]; [k: string]: unknown }
export interface ShowOptions { animate?: boolean; /** show(): ms before the scene's own animation starts */ delay?: number;
  /** the scene before (show) or after (hide), on another player: top layers that look the same in both stay still */ keep?: string | null;
  /** show(): wait in the first frame until play() */ hold?: boolean }
export interface OverlayPlayer {
  setLayout(layout: OverlayLayout): OverlayPlayer;
  setSnapshot(snapshot: unknown): OverlayPlayer;
  setData(flat: Record<string, unknown>): OverlayPlayer;
  pages(): OverlayPage[];
  show(page: string | undefined, opts?: ShowOptions): boolean;
  /** stay: play the exit but keep the last frame on screen (a host that removes the layer itself, e.g. during a scene transition) */
  hide(opts?: ShowOptions & { stay?: boolean }): OverlayPlayer;
  /** starts the animation of a scene shown with hold */
  play(): OverlayPlayer;
  /** after hide(): how long the exit plays, in ms (0 = none) */
  outMs: number;
  /** after hide() with keep: how many top layers the next scene shares, which stay still (0 = none) */
  kept: number;
  /** after show(): how long the scene's own animation plays, in ms (0 = none) */
  inMs: number;
  fit(): void;
  element: HTMLElement;
}
export const OverlayRenderer: {
  VERSION: string;
  createPlayer(host: HTMLElement, opts?: { noResize?: boolean }): OverlayPlayer;
  fromSnapshot(snapshot: unknown): Record<string, string>;
  setAssets(heroes?: unknown, items?: unknown): void;
  /** hero bundles (Overlays Asset) a layer can take its picture from */
  assetProfiles(): { id: string; name: string }[];
  [k: string]: unknown;
};
