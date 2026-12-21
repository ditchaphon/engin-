// Small pure helpers shared by legacy.js and the React pages.

/** Page -> the sidebar item it belongs to (and where Back goes). */
export const PARENT: Record<string, string> = { matchdetail: 'match', newmatch: 'match', game: 'match', manual: 'match', teamdetail: 'teams' };

export const hue = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
export const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** 2026-12-18 -> "18 Dec 2026" (or "18 Dec" without the year) */
export const niceDate = (d?: string, year = true) => { if (!d) return ''; const [y, m, dd] = d.split('-'); return `${+dd} ${MON[+m - 1]}${year ? ' ' + y : ''}`; };
export const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : /(ch|sh|s|x)$/.test(w) ? 'es' : 's'}`;
export const daysBetween = (a: string, b: string) => Math.round((+new Date(b) - +new Date(a)) / 864e5);

export interface TourStatus { k: 'nd' | 'end' | 'up' | 'on'; label: string; rank: number }
/** where a tournament stands today: in progress / starts soon / finished */
export function tourStatus(t: { start?: string; end?: string }): TourStatus {
  const now = todayISO();
  if (!t.start && !t.end) return { k: 'nd', label: 'No dates', rank: 3 };
  if (t.end && t.end < now) return { k: 'end', label: 'Finished', rank: 4 };
  if (t.start && t.start > now) { const n = daysBetween(now, t.start); return { k: 'up', label: n === 1 ? 'Starts tomorrow' : n <= 30 ? `Starts in ${n} days` : `Starts ${niceDate(t.start)}`, rank: 2 }; }
  return { k: 'on', label: 'Ongoing', rank: 1 };
}
export const initials = (n: string) => (String(n).match(/[A-Za-z0-9ก-๙]/g) || ['?']).slice(0, 2).join('').toUpperCase();
/** tournament logo letters: first letter of the first two words (Winter Cup -> WC), else the first two characters */
export const tourInitials = (n: string) => { const w = String(n).replace(/\(.*?\)/g, '').match(/[A-Za-z0-9ก-๙]+/g) || []; return (w.length > 1 ? w[0]![0]! + w[1]![0]! : initials(n)).toUpperCase(); };
