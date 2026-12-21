// Small building blocks shared by the React pages: the same markup as the HTML-string helpers in legacy.js
// (ini, hc, itm, tOpts, opts, roleOpts), so pages look identical whichever way they are drawn.
import { useEffect, useLayoutEffect, useRef, type InputHTMLAttributes, type Ref } from 'react';
import { HERO_PIC, ITEM_PIC, normName, picUrl, team, ROLES, roleL } from './legacy.js';
import { S } from './store';
import { hue } from './util';

interface HeroPics { icon?: string; pick?: string; [kind: string]: string | undefined }

/** team initials / logo square (ini) */
export function Ini({ tag, size = 64 }: { tag: string; size?: number }) {
  const t = S.tour ? team(tag) : null;
  return <div className="ini" style={{ width: size, height: size, fontSize: Math.round(size * .36), backgroundColor: t?.color || '#444', ...(t?.logo ? { backgroundImage: `url(${t.logo})` } : {}) }}>{t?.logo ? null : tag.slice(0, 2)}</div>;
}

/** hero picture chip (hc) */
export function Hc({ name, cls = '', kind = 'icon' }: { name?: string; cls?: string; kind?: string }) {
  if (!name) return <span className={`hc none ${cls}`} title="none" />;
  const h = (HERO_PIC as Record<string, HeroPics>)[normName(name)], f = h && (h[kind] || h.icon || h.pick);
  return f ? <span className={`hc pic ${cls}`} style={{ backgroundImage: `url('${picUrl(f === h[kind] ? kind : h.icon ? 'icon' : 'pick', f)}')` }} title={name} />
    : <span className={`hc ${cls}`} style={{ background: `hsl(${hue(name)} 45% 38%)` }} title={name}>{name.replace(/[^A-Za-z]/g, '').slice(0, 3)}</span>;
}

/** item picture chip (itm) */
export function Itm({ n }: { n?: string }) {
  if (!n) return null;
  const it = (ITEM_PIC as Record<string, { file: string }>)[normName(n)];
  return it ? <span className="item pic" style={{ backgroundImage: `url('${picUrl('item', it.file)}')` }} title={n} />
    : <span className="item" title={n}>{n.split(' ').map(w => w[0]).join('').slice(0, 3)}</span>;
}

/** <option>s for team tags: "FS · FullSense" (tOpts) */
export const TeamOptions = ({ tags }: { tags: string[] }) => <>{tags.map(t => { const n = team(t)?.name; return <option key={t} value={t}>{`${t}${n && n !== t ? ' · ' + n : ''}`}</option>; })}</>;
/** plain <option>s, with an optional blank first option (opts) */
export const Options = ({ list, blank }: { list: string[]; blank?: string }) => <>{blank !== undefined ? <option value="">{blank}</option> : null}{list.map(x => <option key={x}>{x}</option>)}</>;
/** role <option>s (roleOpts) */
export const RoleOptions = () => <>{(ROLES as string[]).map(r => <option key={r} value={r}>{roleL(r)}</option>)}</>;

/** An input that reports the browser's own `change` event (on Enter or when it loses focus), like the
 *  `onchange =` handlers of the old pages; React's onChange fires on every key instead. */
export function ChangeInput({ onCommit, ref: outer, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> & { ref?: Ref<HTMLInputElement>; onCommit: (e: Event & { target: HTMLInputElement }) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const cb = useRef(onCommit); cb.current = onCommit;
  useEffect(() => { const el = ref.current!; const h = (e: Event) => cb.current(e as Event & { target: HTMLInputElement }); el.addEventListener('change', h); return () => el.removeEventListener('change', h); }, []);
  const setRef = (el: HTMLInputElement | null) => { ref.current = el; if (typeof outer === 'function') outer(el); else if (outer) outer.current = el; };
  return <input ref={setRef} {...rest} />;
}

/** A ChangeInput that, like a field of the old innerHTML pages, shows `value` again after every redraw
 *  (what the user typed is kept only once their change handler stores it). */
export function SyncInput({ value, ...rest }: Parameters<typeof ChangeInput>[0] & { value: string | number }) {
  const ref = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => { const el = ref.current!; if (el.value !== String(value)) el.value = String(value); });
  return <ChangeInput ref={ref} defaultValue={value} {...rest} />;
}

const objIds = new WeakMap<object, number>(); let nextObjId = 0;
/** a stable React key for an object that has no id of its own */
export const objKey = (o: object) => { if (!objIds.has(o)) objIds.set(o, ++nextObjId); return objIds.get(o)!; };
