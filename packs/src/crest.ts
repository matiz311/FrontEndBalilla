// Crests of the city themes (ADR 0023): the look of a football badge, drawn by us. The charge is a monument or a thing of the place;
// never the emblem, the animal, the monogram or the layout of a club, and never the arms of a municipality.
export type Shape = 'heater' | 'spade' | 'square' | 'hex' | 'round' | 'oval';
export type Layout = 'chief' | 'ring' | 'base' | 'bend' | 'pale';
/** Drawn in a box from -20 to 20, standing on y = 18: `c` is the colour of the charge, `d` the field that shows through. */
export type Charge = (c: string, d: string) => string;
export interface CrestSpec {shape: Shape; layout: Layout; /** Field, charge, and the two colours of the pattern. */ field: string; on: string; a: string; b: string; charge: Charge}

const SHAPES: Record<Shape, string> = {
  heater: 'M6 6H74V46C74 68 58 80 40 88 22 80 6 68 6 46z',
  spade: 'M6 12Q23 14 40 4 57 14 74 12C76 40 78 70 40 88 2 70 4 40 6 12z',
  square: 'M6 6H74V66Q74 76 64 77 48 78 40 88 32 78 16 77 6 76 6 66z',
  hex: 'M40 3L74 16V64L40 89 6 64V16z',
  round: 'M40 9a37 37 0 1 0 0 74 37 37 0 1 0 0-74z',
  oval: 'M40 3C64 3 72 24 72 46 72 70 58 89 40 89 22 89 8 70 8 46 8 24 16 3 40 3z',
};
const times = (n: number, d: (i: number) => string) => Array.from({length: n}, (_, i) => d(i)).join('');
const p = (d: string, fill: string, more = '') => `<path d="${d}" fill="${fill}"${more}/>`;
/** Stroked line of a charge. */
export const s = (d: string, c: string, w = 2, more = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"${more}/>`;
export {p, times};
const bars = (x: number, y: number, w: number, h: number, a: string, b: string, step = 8) => p(`M${x} ${y}h${w}v${h}h${-w}z`, a) + p(times(Math.floor(w / step / 2) + 1, i => { const l = x + step / 2 + i * step * 2, q = Math.min(step, x + w - l); return q > 0 ? `M${l} ${y}h${q}v${h}h${-q}z` : ''; }), b);
const ball = (x: number, y: number, r: number, c: string, k: string) => `<g transform="translate(${x} ${y}) scale(${r / 10})">${p('M0-10a10 10 0 1 0 0 20 10 10 0 1 0 0-20z', c, ` stroke="${k}" stroke-width="2"`)}${p('M0-4.500L4.300-1.400 2.700 3.700H-2.700L-4.300-1.400z', k)}${s('M0-4.500V-10M4.300-1.400L9.500-3M2.700 3.700L5.900 8M-2.700 3.700L-5.900 8M-4.300-1.400L-9.500-3', k, 1.5)}</g>`;

export function crest({shape, layout, field, on, a, b, charge}: CrestSpec): string {
  const d = SHAPES[shape], k = '#101218', at = (x: number, y: number, q: number) => `<g transform="translate(${x} ${y}) scale(${q})">${charge(on, field)}</g>`;
  const body = {
    chief: () => p('M0 0h80v92H0z', field) + bars(0, 58, 80, 34, a, b) + p('M0 56h80v4H0z', on) + at(40, 33, 1.12) + ball(40, 73, 8, '#ffffff', k),
    ring: () => bars(0, 0, 80, 92, a, b, 7) + `<circle cx="40" cy="46" r="27.500" fill="${field}" stroke="${on}" stroke-width="2.500"/>` + at(40, 45, 1),
    base: () => p('M0 0h80v92H0z', field) + p('M0 64h80v28H0z', a) + p('M0 64h80v7H0z', b) + at(40, 42, 1.22) + ball(40, 78, 6, '#ffffff', k),
    bend: () => p('M0 0h80v92H0z', a) + p('M80 0v92H0z', b) + `<circle cx="40" cy="44" r="26" fill="${field}" stroke="${on}" stroke-width="2.500"/>` + at(40, 43, 0.95),
    pale: () => p('M0 0h80v92H0z', a) + p('M12.500 0h4v92h-4zM63.500 0h4v92h-4z', b) + p('M18 0h44v92H18z', field) + s('M18 0v92M62 0v92', on, 1.6) + at(40, 40, 1.12) + ball(40, 73, 6.5, '#ffffff', k),
  }[layout]();
  // Twice outlined, dark outside and light inside: it reads on any theme.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 92" width="80" height="92"><clipPath id="c"><path d="${d}"/></clipPath><g clip-path="url(#c)">${body}</g>${s(d, '#ffffff', 5)}${s(d, k, 2.4)}</svg>`.replace(/(\.\d)00\b/g, '$1').replace(/(\.\d+?)0+(?=[^\d])/g, '$1');
}

// ---- Charges of «I Migliori di Italia» and «Italia»; those of the Amarcord cities are in crests.ts
const waves = (y: number, c: string, n = 2) => s(times(n, i => `M-20 ${y + i * 5}q5-4 10 0t10 0 10 0 10 0`), c, 2);
const vesuvio: Charge = c => p('M-20 10L-9-8-5-10-2-7 2-9 5-12 20 10z', c) + s('M1-13q-4-3 0-6', c, 2) + waves(14, c);
const mole: Charge = (c, d) => p('M-1.200-22h2.400L2-12H-2zM-4-12h8v4h-8zM-6-8h12L13 5H-13zM-15 6h30v3h-30zM-13 9h26v9h-26z', c) + s('M-3-7L-6 4M3-7L6 4M0-7V4', d, 1.2) + p(times(5, i => `M${-11 + i * 5} 18v-5a1.500 1.500 0 0 1 3 0v5z`), d);
const navigli: Charge = (c, d) => p('M-20 6Q0-14 20 6v5h-6Q0-4-14 11h-6z', c) + s('M-18 1Q0-19 18 1M-12-4v5M-6-8v6M0-9v6M6-8v6M12-4v5', c, 1.6) + waves(13, c) + p('M-6 10q6 4 12 0l-2 4h-8z', c) + s('M0 10V4', d === c ? d : c, 1.4);
const duomo: Charge = (c, d) => p('M-19 18V0l3-7 3 7v0l3-5 3-8 3 8 4-10 4 10 3-8 3 8 3 5 3-7 3 7V18z', c) + s('M0-15v-7M-7-13v-4M7-13v-4M-16-7v-4M16-7v-4', c, 1.4) + p('M-3 18V10a3 4 0 0 1 6 0v8zM-13 18v-6a2 3 0 0 1 4 0v6zM9 18v-6a2 3 0 0 1 4 0v6z', d) + `<circle cy="0" r="3" fill="${d}"/>`;
const torri: Charge = (c, d) => p('M-8 18L-6-19h7L2 18z', c) + p('M7 18L10-4h7L15 18z', c) + p('M-7-22h9v4h-9zM9-6h9v3H9zM-14 15h34v3h-34z', c) + p('M-4-12h3v4h-3zM-4-3h3v4h-3zM12 3h2.500v4h-2.500z', d);
const colosseo: Charge = (c, d) => p('M-20 16V-6q8-7 22-8l3 5 4-1 2 6 9 3v17q-20 8-40 0z', c) + p(times(3, r => times(6, i => { const x = -17 + i * 6, y = -4 + r * 7 + Math.round(Math.abs(i - 2.5)) * -0.6; return r === 0 && i > 3 ? '' : `M${x} ${y + 4.5}v-3a1.700 1.900 0 0 1 3.400 0v3z`; })), d);
const pantheon: Charge = (c, d) => p('M-15-6Q0-24 15-6zM-19 0L0-10 19 0zM-19 1h38v3h-38zM-19 15h38v3h-38z', c) + p(times(6, i => `M${-17 + i * 6.2} 5h3v9h-3z`), c) + p('M-9-2L0-6.500 9-2z', d);
const cupola: Charge = (c, d) => p('M-2-20h4v5h-4zM-15 4C-14-10-6-15 0-15S14-10 15 4zM-17 5h34v4h-34zM-15 9h30v9h-30z', c) + s('M0-14V4M-5-13Q-9-6-9 4M5-13Q9-6 9 4', d, 1.4) + p('M-11 13a1.800 1.800 0 1 0 .100 0zM0 13a1.800 1.800 0 1 0 .100 0zM11 13a1.800 1.800 0 1 0 .100 0z', d) + s('M0-20v-3', c, 1.5);
const cittaAlta: Charge = (c, d) => p('M-20 18V8l6-3V-6h5v8l3-1V-15l2.500-4 2.500 4V0l4 1V-9q3-5 6 0V4l7 4v10z', c) + s('M-20 12h40', d, 1.6) + p('M-3 18v-3a3 3 0 0 1 6 0v3zM-12.500-2h2v3h-2zM-4-10h2v3h-2zM8-4h2v3H8z', d);
const alpi: Charge = (c, d) => p('M-20 6L-10-10-5-4 3-18 11-4 14-8 20 6z', c) + p('M3-18L-1-11 2-9 4-11 7-9 7.500-10zM-10-10l-3 5 3-1 2 2 1-2z', d) + waves(11, c);
const lanterna: Charge = (c, d) => p('M-2-22h4v3h-4zM-4-19h8v5h-8zM-6-14h12v2.500H-6zM-4-11h8L5 0H-5zM-7 0H7v2.500H-7zM-5 3H5L7 15H-7zM-13 15h26v3h-26z', c) + p('M-2-18h4v3h-4zM-1.500-6h3v3h-3zM-1.500 6h3v4h-3z', d) + s('M7-17l12-4M7-15l12 2M-7-17l-12-4M-7-15l-12 2', c, 1.6);
const fenicottero: Charge = c => s('M7-14C1-20-6-13-1-7S6 0 0 3', c, 3.4) + p('M-12 4Q-6-3 4 0 13 3 16-2 15 9 4 10-6 11-12 4z', c) + p('M5-17a4 4 0 0 1 6 2l3 5-4-1-3-1z', c) + s('M0 9v9M4 9l5 3-4 6', c, 1.6) + s('M-14 18h30', c, 1.6);
const vela: Charge = (c, d) => p('M-20 5L-11-7-5-1 4-13 20 5z', c, ' opacity=".45"') + p('M-1-18V8h-12zM2-13L13 8H2z', c) + p('M-15 10h30l-4 5h-22z', c) + s('M-20 18q5-3 10 0t10 0 10 0 10 0', c, 1.8) + s('M-1-12L-7 5', d, 1);
const campanile: Charge = (c, d) => p('M-4-14L0-22 4-14zM-5-13H5V8H-5z', c) + p('M-20 18Q-14 8-5 7H5Q15 8 20 18z', c) + p('M-2.500-5v-3a2.500 2.500 0 0 1 5 0v3zM-1.500 1h3v3h-3z', d) + p('M-14 9v-6l4-3 4 3v6zM6 9v-5l4-3 4 3v6z', c) + s('M-15 14q15-5 30 0', d, 1.3);
const rosone: Charge = (c, d) => `<circle r="18" fill="${c}"/>` + times(12, i => `<path d="M0-5Q-4-12 0-15.500 4-12 0-5z" transform="rotate(${i * 30})" fill="${d}"/>`) + `<circle r="4" fill="${d}"/><circle r="2" fill="${c}"/>`;
const villa: Charge = (c, d) => p('M-20-4h40v18h-40zM-8-9L0-14 8-9v5H-8zM-20-7h40v2h-40z', c) + p(times(7, i => i === 3 ? '' : `M${-17.5 + i * 5.3} -1h3v4h-3zM${-17.5 + i * 5.3} 6h3v5h-3z`) + 'M-2.500 14V6a2.500 2.500 0 0 1 5 0v8z', d) + s('M-20 17.500h40', c, 2) + s('M0-14v-5h5', c, 1.4);
const battistero: Charge = (c, d) => p('M-13-14h26V18h-26zM-15-17h30v3h-30zM-12-22h3v5h-3zM9-22h3v5H9zM-1.500-22h3v5h-3z', c) + p(times(3, r => times(5, i => `M${-10.5 + i * 4.6} ${-6 + r * 7}v-3.500h2.600v3.500z`)) + 'M-3 18v-4a3 3 0 0 1 6 0v4z', d);
const piastrelle: Charge = (c, d) => times(9, i => { const x = -19 + (i % 3) * 13, y = -19 + Math.floor(i / 3) * 13; return i % 2 ? s(`M${x + 0.7} ${y + 0.7}h10.600v10.600h-10.600z`, c, 1.5) + p(`M${x + 6} ${y + 2.5}l3.500 3.500-3.500 3.500-3.500-3.500z`, c) : p(`M${x} ${y}h12v12h-12z`, c) + p(`M${x} ${y}a6 6 0 0 0 6 6 6 6 0 0 0 6-6zM${x} ${y + 12}a6 6 0 0 1 6-6 6 6 0 0 1 6 6z`, d); });
const castelloColle: Charge = (c, d) => p('M-20 18Q-10 5 0 5T20 18z', c) + p('M-13 6V-6h26V6zM-15-8h30v3h-30zM-4-8v-7h8v7zM-2.500-15L0-21l2.500 6z', c) + p(times(4, i => `M${-10.5 + i * 6} -2.500h3v4h-3z`), d) + s('M-12 14q12-7 24 0', d, 1.3);
const gondola: Charge = c => p('M-19-8q3 16 14 17H8q8-1 11-13-4 5-9 5H-6Q-14 1-15-8z', c) + s('M-17-8v-6h5M-17-11h4M-17-5h5M-16-2h5', c, 1.8) + s('M6 4L12-14M12-14l4-3', c, 1.6) + waves(13, c);

/** Colours: `[field, charge, pattern a, pattern b]`. */
export const make = (shape: Shape, layout: Layout, [field, on, a, b]: [string, string, string, string], charge: Charge) => crest({shape, layout, field, on, a, b, charge});
const W = '#ffffff', K = '#111111';
export const cityCrests: Record<string, string> = {
  napoli: make('spade', 'base', ['#2d9fe0', W, '#0b4877', W], vesuvio), 'torino-bn': make('hex', 'pale', [W, K, K, W], mole),
  'milano-na': make('square', 'chief', ['#1767c7', W, '#1767c7', '#0a0a0a'], navigli), 'milano-rn': make('hex', 'chief', ['#0a0a0a', W, '#d3202b', '#0a0a0a'], duomo),
  bologna: make('round', 'ring', ['#1b2f5e', W, '#b3202e', '#1b2f5e'], torri), 'roma-gr': make('oval', 'base', ['#8e1b2a', '#f2b233', '#f2b233', '#5c0f1a'], colosseo),
  'roma-bc': make('round', 'bend', [W, '#1f6a9c', '#8fcdf0', '#5fb2e2'], pantheon), firenze: make('spade', 'base', ['#5f2da0', W, '#3c1a6b', W], cupola),
  bergamo: make('square', 'pale', ['#1d5fa8', W, K, '#1d5fa8'], cittaAlta), 'torino-gr': make('oval', 'bend', ['#7a1f33', W, '#7a1f33', '#4d0f1e'], alpi),
  genova: make('heater', 'bend', [W, '#14264f', '#a81e2d', '#14264f'], lanterna), cagliari: make('spade', 'chief', [W, '#b3202e', '#b3202e', '#1f3f7d'], fenicottero),
  como: make('heater', 'base', ['#1f4fd0', W, W, '#8fb0ff'], vela), frosinone: make('round', 'bend', ['#1f5fae', '#f7d21e', '#f7d21e', '#1f5fae'], campanile),
  lecce: make('square', 'ring', ['#c8281e', '#f5c518', '#f5c518', '#c8281e'], rosone), monza: make('oval', 'chief', ['#c4122f', W, W, '#c4122f'], villa),
  parma: make('hex', 'bend', ['#1b3f94', '#f5d033', '#f5d033', '#1b3f94'], battistero), sassuolo: make('square', 'pale', ['#0a0a0a', '#2fc173', '#18a558', '#0a0a0a'], piastrelle),
  udine: make('heater', 'chief', [K, W, W, K], castelloColle), venezia: make('oval', 'base', [K, '#f58233', '#1f8a55', '#f58233'], gondola),
};
