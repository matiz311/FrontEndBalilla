import {getStroke} from 'perfect-freehand';
import {pointsOnPath} from 'points-on-path';
import rough from 'roughjs/bin/rough';
import {chance, curve, f, type P} from './draw';

// The hand of the drawings (ADR 0026). No outline is a line of even width: it is a few brush strokes that swell and taper, heavier away
// from the light; the colour slips a little past them, and shadows are hatched. Craft after the illustration guides of MengTo/Skills (MIT);
// strokes by perfect-freehand, hatching by Rough.js. Everything runs when the packs are built: the app only receives the finished SVG.
type Line = readonly P[];
const LIGHT = [-0.62, -0.78] as const;
const far = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** The path as points at even distance. */
export function flat(d: string, step = 2.6): P[][] {
  return pointsOnPath(d, 0.25, 0.25).map(raw => {
    const out: P[] = []; let left = 0;
    raw.forEach((p, i) => { const b = p as unknown as P; if (!i) { out.push(b); return; } const a = raw[i - 1] as unknown as P, l = far(a, b); let at = step - left; for (; at <= l; at += step) out.push([a[0] + (b[0] - a[0]) * at / l, a[1] + (b[1] - a[1]) * at / l]); left = l - (at - step); });
    const end = raw.at(-1) as unknown as P | undefined; if (end && far(out.at(-1)!, end) > step * 0.35) out.push(end);
    return out;
  }).filter(l => l.length > 1);
}
/** Drops the points that a line would pass by anyway: a third of the weight, the same mark. */
const thin = (pts: number[][], slack = 0.13): number[][] => {
  if (pts.length < 3) return pts; const [a, b] = [pts[0]!, pts.at(-1)!], u = b[0]! - a[0]!, v = b[1]! - a[1]!, m = Math.hypot(u, v); let at = 0, most = 0;
  for (let i = 1; i < pts.length - 1; i++) { const p = pts[i]!, q = m ? Math.abs((p[0]! - a[0]!) * v - (p[1]! - a[1]!) * u) / m : Math.hypot(p[0]! - a[0]!, p[1]! - a[1]!); if (q > most) { most = q; at = i; } }
  return most > slack ? [...thin(pts.slice(0, at + 1), slack).slice(0, -1), ...thin(pts.slice(at), slack)] : [a, b];
};
const shape = (pts: number[][]) => pts.length < 3 ? '' : `M${pts.map(([x, y]) => `${f(x!)} ${f(y!)}`).join('L')}z`;
/** One brush stroke through points: `press` from 0 to 1 along it, `w` the width at middle pressure. Marks given by a few points are bent into a curve. */
export function brush(pts: Line, w: number, press: (t: number, i: number) => number = t => 0.35 + 0.5 * Math.sin(Math.PI * t), taper: [number, number] = [w * 3, w * 4]): string {
  if (pts.length < 2) return '';
  if (pts.length < 8) { const all = pts.slice(1).reduce((q, p, i) => q + far(p, pts[i]!), 0), fine = flat(curve(pts), Math.max(0.8, all / 7))[0]; if (fine) pts = fine; }
  const len = pts.slice(1).reduce((q, p, i) => q + far(p, pts[i]!), 0), k = Math.min(1, len * 0.45 / Math.max(taper[0], taper[1], 0.01));
  return shape(thin(getStroke(pts.map(([x, y], i) => [x, y, press(i / (pts.length - 1), i)]), {size: w * 0.95, thinning: 0.72, smoothing: 0.35, streamline: 0, simulatePressure: false, start: {taper: taper[0] * k, cap: true}, end: {taper: taper[1] * k, cap: true}, last: true})));
}
/** The outline of a shape in a few separate strokes, open where the light falls. */
export function outline(d: string, w: number, seed = 1): string {
  const r = chance(seed * 97 + d.length);
  return flat(d, Math.max(1.7, Math.min(4, w * 1.35))).map(l => {
    const closed = far(l[0]!, l.at(-1)!) < 3, wave = r() * 9, c = [l.reduce((q, p) => q + p[0], 0) / l.length, l.reduce((q, p) => q + p[1], 0) / l.length] as const;
    const press = (p: P, i: number) => { const u = p[0] - c[0], v = p[1] - c[1], m = Math.hypot(u, v) || 1; return Math.min(1, Math.max(0.12, 0.5 - 0.3 * (u * LIGHT[0] + v * LIGHT[1]) / m + 0.13 * Math.sin(i * 0.33 + wave))); };
    if (!closed) return brush(l, w, (_, i) => press(l[i]!, i));
    const m = l.length, from = l.reduce((best, p, i) => (p[0] * LIGHT[0] + p[1] * LIGHT[1] > l[best]![0] * LIGHT[0] + l[best]![1] * LIGHT[1] ? i : best), 0), count = m < 16 ? 1 : m < 60 ? 2 : 3;
    let out = '';
    for (let k = 0; k < count; k++) { const a = Math.round(k * m / count + (k ? -1 - r() * 2 : m * 0.012)), b = Math.round((k + 1) * m / count + (k === count - 1 ? -m * 0.02 : 1 + r() * 2)); const part = Array.from({length: b - a + 1}, (_, i) => l[(from + a + i + m * 2) % m]!); out += brush(part, w, (_, i) => press(part[i]!, i + a), [w * 1.6, w * 2.4]); }
    return out;
  }).join('');
}
export const Ink = ({d, c, w = 2.4, seed}: {d: string; c: string; w?: number; seed?: number}) => <path d={outline(d, w, seed)} fill={c} />;
const pen = rough.generator();
/** Hatching inside a shape, drawn by hand. */
export const Hatch = ({d, c, gap = 3, angle = -52, w = 0.9, seed = 5, o}: {d: string; c: string; gap?: number; angle?: number; w?: number; seed?: number; o?: number}) =>
  <path d={pen.toPaths(pen.path(d, {seed, stroke: 'none', fill: c, fillStyle: 'hachure', hachureGap: gap, hachureAngle: angle, fillWeight: w, roughness: 0.7, disableMultiStroke: true, disableMultiStrokeFill: true})).map(p => p.d).join('').replace(/-?\d+\.\d+/g, x => f(Number(x)))} fill="none" stroke={c} stroke-width={w} stroke-linecap="round" opacity={o} />;
/** Colour, shade, hatching and outline of one thing. */
export const Toon = ({d, c, k, w = 2.4, slip = [1.3, 0.9], shade, sc, hatch, hc, gap, seed}: {d: string; c: string; k: string; w?: number; slip?: readonly [number, number]; shade?: string; sc?: string; hatch?: string; hc?: string; gap?: number; seed?: number}) =>
  <><path d={d} fill={c} transform={`translate(${slip[0]} ${slip[1]})`} />{shade && <path d={shade} fill={sc} />}{hatch && <Hatch d={hatch} c={hc ?? k} gap={gap} />}<Ink d={d} c={k} w={w} seed={seed} /></>;
/** Dry brush: bristles that start and end where they like. */
export function dry(seed: number, pts: Line, wide: number, bristles: number, w: number): string {
  const r = chance(seed); let out = '';
  for (let b = 0; b < bristles; b++) { const off = (b / Math.max(1, bristles - 1) - 0.5) * wide + (r() - 0.5) * wide / bristles, a = Math.floor(r() * pts.length * 0.22), z = pts.length - Math.floor(r() * pts.length * 0.3);
    const line = pts.slice(a, z).map((p, i, l) => { const q = l[Math.min(l.length - 1, i + 1)]!, o = l[Math.max(0, i - 1)]!, u = q[0] - o[0], v = q[1] - o[1], m = Math.hypot(u, v) || 1; return [p[0] - v / m * off, p[1] + u / m * off] as P; });
    out += brush(line, w * (0.9 + r() * 1.1)); }
  return out;
}
/** Drops thrown by the brush. */
export const splash = (seed: number, x: number, y: number, count: number, spread: number, size = 1.6): string => { const r = chance(seed); return Array.from({length: count}, () => { const a = r() * 2 * Math.PI, q = Math.sqrt(r()) * spread, u = x + Math.cos(a) * q, v = y + Math.sin(a) * q, s = size * (0.3 + r() * r() * 1.6), t = r() * 3; return shape(Array.from({length: 7}, (_, i) => { const e = s * (0.7 + r() * 0.6); return [u + Math.cos(t + i * 0.9) * e, v + Math.sin(t + i * 0.9) * e]; })); }).join(''); };
