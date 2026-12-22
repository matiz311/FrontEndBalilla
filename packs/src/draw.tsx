import type {ComponentChildren} from 'preact';

// Tools shared by the drawings of the packs (drawings.tsx, choir.tsx).
export const W = 360, H = 130;
export const n = (count: number) => Array.from({length: count}, (_, i) => i);
export const f = (x: number) => String(Math.round(x * 10) / 10);
export type P = readonly [number, number];
/** Repeatable chance: the same drawing at every build. */
export const chance = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const poly = (pts: readonly P[]) => `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}z`;
export const on = (x: number, y: number, r: number, a: number): P => [x + r * Math.cos(a), y + r * Math.sin(a)];
export const ring = (x: number, y: number, r: number) => `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0`;
/** A slice of ring between two radii and two angles. */
export const slice = (x: number, y: number, r1: number, r2: number, a: number, b: number) => { const big = b - a > Math.PI ? 1 : 0, [p, q, r, s] = [on(x, y, r2, a), on(x, y, r2, b), on(x, y, r1, b), on(x, y, r1, a)];
  return `M${p.map(f).join(' ')}A${f(r2)} ${f(r2)} 0 ${big} 1 ${q.map(f).join(' ')}L${r.map(f).join(' ')}A${f(r1)} ${f(r1)} 0 ${big} 0 ${s.map(f).join(' ')}z`; };
/** A smooth line through points. */
export const curve = (pts: readonly P[]) => pts.slice(0, -1).reduce((d, p1, i) => { const p0 = pts[i - 1] ?? p1, p2 = pts[i + 1]!, p3 = pts[i + 2] ?? p2;
  return `${d}C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`; }, `M${f(pts[0]![0])} ${f(pts[0]![1])}`);
export const Bg = ({c}: {c: string}) => <rect width={W} height={H} fill={c} />;
export const Clip = ({id, d, children}: {id: string; d: string; children: ComponentChildren}) => <><clipPath id={id}><path d={d} /></clipPath><g clip-path={`url(#${id})`}>{children}</g></>;
/** One path per colour: thousands of marks stay light. */
export class Marks { by = new Map<string, string[]>(); add(c: string, d: string) { const l = this.by.get(c); if (l) l.push(d); else this.by.set(c, [d]); }
  fill = () => [...this.by].map(([c, d]) => <path key={c} d={d.join('')} fill={c} />);
  line = (w: number, cap: 'round' | 'butt' = 'round') => [...this.by].map(([c, d]) => <path key={c} d={d.join('')} fill="none" stroke={c} stroke-width={w} stroke-linecap={cap} />); }

export const pencil = (r: () => number, pts: readonly P[], passes: number, off: number) => n(passes).map(() => curve(pts.map(([x, y]) => [x + (r() - 0.5) * off, y + (r() - 0.5) * off] as P))).join('');
