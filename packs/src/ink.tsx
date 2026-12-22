import {getStroke} from 'perfect-freehand';
import {pointsOnPath} from 'points-on-path';
import type {ComponentChildren} from 'preact';
import {curve, f, type P} from './draw';

// The hand of the drawings (ADR 0026): clean shapes, one even outline, one flat shade. No hatching, splashes or broken lines (owner's
// request of 22/12/2026). A tapering stroke is kept for the few marks that need it: steam, a highlight, a branch. Strokes by
// perfect-freehand. Everything runs when the packs are built: the app only receives the finished SVG.
const far = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** The path as points at even distance. */
function flat(d: string, step: number): P[] {
  const raw = (pointsOnPath(d, 0.15, 0.1)[0] ?? []) as unknown as P[], out: P[] = []; let left = 0;
  raw.forEach((b, i) => { if (!i) { out.push(b); return; } const a = raw[i - 1]!, l = far(a, b); let at = step - left; for (; at <= l; at += step) out.push([a[0] + (b[0] - a[0]) * at / l, a[1] + (b[1] - a[1]) * at / l]); left = l - (at - step); });
  if (raw.length && far(out.at(-1)!, raw.at(-1)!) > 0.3) out.push(raw.at(-1)!);
  return out;
}
/** A smooth stroke through a few points, `from` and `to` wide, pointed at the ends asked. */
export function sweep(pts: readonly P[], from: number, to = from, tips: 'both' | 'end' | 'none' = 'both'): string {
  const line = flat(curve(pts), 1.6), size = Math.max(from, to), len = line.length * 1.6;
  const edge = getStroke(line.map(([x, y], i) => [x, y, (from + (to - from) * i / (line.length - 1)) / size]), {size, thinning: 1, easing: t => t, smoothing: 0.6, streamline: 0.2, simulatePressure: false, start: {taper: tips === 'both' ? len * 0.35 : 0, cap: true}, end: {taper: tips === 'none' ? 0 : len * 0.45, cap: true}, last: true});
  // Through the middle of each side: curves, not corners.
  return edge.length < 4 ? '' : `${edge.reduce((d, [x, y], i) => { const [u, v] = edge[(i + 1) % edge.length]!; return `${d}${i ? 'Q' : 'M'}${i ? `${f(x!)} ${f(y!)} ` : ''}${f((x! + u!) / 2)} ${f((y! + v!) / 2)}`; }, '')}z`;
}
export const Line = ({d, c, w = 2}: {d: string; c: string; w?: number}) => <path d={d} fill="none" stroke={c} stroke-width={w} stroke-linecap="round" stroke-linejoin="round" />;
/** One thing: colour, what is painted on it, and its outline on top. */
export const Toon = ({d, c, k, w = 2, children}: {d: string; c: string; k: string; w?: number; children?: ComponentChildren}) => <><path d={d} fill={c} />{children}<Line d={d} c={k} w={w} /></>;
