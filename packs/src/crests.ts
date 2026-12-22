// Crests of the Amarcord cities: same rules as src/lib/crest.ts (ADR 0023).
import {make, p, s, times, type Charge} from '../../src/lib/crest';

const waves = (y: number, c: string, n = 2) => s(times(n, i => `M-20 ${y + i * 5}q5-4 10 0t10 0 10 0 10 0`), c, 2);
const merlons = (x: number, y: number, n: number, c: string, w = 3, g = 2) => p(times(n, i => `M${x + i * (w + g)} ${y}h${w}v4h${-w}z`), c);
const arch = (x: number, y: number, w: number, h: number) => `M${x} ${y}v${-h + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0v${h - w / 2}z`;

const ghirlandina: Charge = (c, d) => p('M-1-23h2L4-9H-4zM-6-9H6v3H-6zM-5-6H5V13H-5zM-8 13H8v5H-8z', c) + p(times(3, i => arch(-3, 1 + i * 5.5, 2.4, 4) + arch(0.6, 1 + i * 5.5, 2.4, 4)), d) + s('M-19 18h38', c, 2);
const arena: Charge = (c, d) => p('M-20 16V-2h30V-14h8V0l2 2v14q-20 6-40 0z', c) + p(times(5, i => arch(-18 + i * 7.4, 6, 4.6, 6) + arch(-18 + i * 7.4, 15.5, 4.6, 7)) + arch(12, -4, 3.6, 7), d);
const diga: Charge = (c, d) => p('M-20-6h40v5h-40zM-19-14h9v8h-9zM10-14h9v8h-9zM-20-17h11v3h-11zM9-17h11v3H9z', c) + p(times(5, i => `M${-19 + i * 8.5} -1h4V10h-4z`), c) + p('M-16.500-11.500h4v3h-4zM12.500-11.500h4v3h-4z', d) + s(times(4, i => `M${-13 + i * 8.5} 1v8`), c, 1.4) + waves(13, c);
const castelloBs: Charge = (c, d) => p('M-20 18Q-12 8-10 8h20q2 0 10 10z', c) + p('M-13-4h26V9h-26zM-17-12h8V9h-8zM9-12h8V9H9zM-4-18h8V0h-8z', c) + merlons(-17, -16, 2, c, 3, 2) + merlons(9, -16, 2, c, 3, 2) + merlons(-4, -22, 2, c, 3, 2) + p(arch(-3, 9, 6, 8) + 'M-14-7h2v4h-2zM12-7h2v4h-2zM-1-13h2v5h-2z', d);
const violino: Charge = (c, d) => `<g transform="rotate(28)">${p('M-1.500-22h3v20h-3zM-3-23h6v3h-6z', c)}${p('M0-6C7-7 9-1 6 3 3 6 5 8 7 10 10 16 5 21 0 21S-10 16-7 10C-5 8-3 6-6 3-9-1-7-7 0-6z', c)}${s('M-3 3q-1 4 0 7M3 3q1 4 0 7M-2.500 12h5M0-5v16', d, 1.2)}</g>${s('M-16 14L14-16', c, 1.4)}`;
const rotonda: Charge = (c, d) => p('M-12-4Q0-20 12-4zM-20-3h40v4h-40zM-9 5L0-2 9 5zM-20 1h11v14h-11zM9 1h11v14H9zM-9 5H9v2H-9zM-11 15h22v3h-22zM-20 15h40v3h-40z', c) + p(times(4, i => `M${-8 + i * 4.7} 7h2v8h-2z`), c) + p('M-16 5h3v5h-3zM13 5h3v5h-3z', d) + s('M0-13v-4', c, 1.5);
const gotico: Charge = (c, d) => p('M-18-9h36V18h-36zM-20-18h5V18h-5zM15-18h5V18h-5zM-4-16h8v7h-8z', c) + merlons(-13, -13, 2, c, 3, 2) + merlons(5, -13, 2, c, 3, 2) + p(times(4, i => `M${-14 + i * 7.6} 18V8q2.600-6 5.200 0V18z`) + times(5, i => arch(-13 + i * 5.6, -1, 3.2, 5)), d);
const portici: Charge = (c, d) => p('M-20-3h40v21h-40zM-4-15H4v12h-8zM-5-18H5v3H-5zM-3-18L0-23l3 5z', c) + p(times(5, i => arch(-18.5 + i * 7.8, 18, 5.6, 11)) + times(7, i => `M${-18 + i * 5.7} 1h2v3h-2z`), d) + `<circle cy="-10" r="3" fill="${d}"/>` + s('M0-12v2h1.500', c, 0.9);
const gaudenzio: Charge = (c, d) => p('M-1-24h2L2-14H-2zM-4-14h8v5h-8zM-8-9H8Q12-4 12 0H-12Q-12-4-8-9zM-13 0h26v3h-26zM-11 3h22v6h-22zM-14 9h28v3h-28zM-12 12h24v6h-24z', c) + p(times(6, i => `M${-9.5 + i * 3.5} 4h1.500v4h-1.500z`) + times(4, i => arch(-9.6 + i * 5.2, 18, 3.2, 5)), d) + s('M-3-8Q-5-4-5 0M3-8Q5-4 5 0', d, 1);
const mulino: Charge = (c, d) => `<g transform="translate(0 -2)"><circle r="15" fill="none" stroke="${c}" stroke-width="3"/><circle r="9" fill="none" stroke="${c}" stroke-width="1.500"/>${times(8, i => `<path d="M-1-18h2V0h-2zM-3-20h6v4h-6z" transform="rotate(${i * 45})" fill="${c}"/>`)}<circle r="3.500" fill="${c}"/><circle r="1.400" fill="${d}"/></g>${s('M-20 17q5-4 10 0t10 0 10 0 10 0', c, 2.4)}`;
const libro: Charge = (c, d) => p('M0-8Q-9-15-20-11V12Q-9 8 0 14 9 8 20 12V-11Q9-15 0-8z', c) + s('M0-7V13M-16-6q6-1 12 2M-16-1q6-1 12 2M-16 4q6-1 12 2M16-6q-6-1-12 2M16-1q-6-1-12 2M16 4q-6-1-12 2', d, 1.4) + s('M-20 16q11-4 20 2 9-6 20-2', c, 1.8);
const estense: Charge = (c, d) => p('M-20-12h9V10h-9zM11-12h9V10h-9zM-5-17H5V10H-5zM-20-2h40V10h-40zM-18-15h5v3h-5zM13-15h5v3h-5zM-3-20h6v3h-6z', c) + p(arch(-2.5, 10, 5, 7) + 'M-17-7h3v3h-3zM14-7h3v3h-3zM-1.500-12h3v4h-3zM-9 2h2v3h-2zM7 2h2v3H7z', d) + s('M-20 14h40M-14 18h28', c, 2);
const galeone: Charge = (c, d) => p('M-18 5h34l3-5v5q-3 9-9 9h-20q-7-2-8-9z', c) + p('M-12-14q8 6 0 15h9q5-8 0-15zM1-18q9 8 0 19h11q6-10 0-19z', c) + s('M-9-18V5M4-22V5M4-22h7M-18 4l-3-6', c, 1.5) + s('M-14 8h26', d, 1.3) + s('M-20 18q5-3 10 0t10 0 10 0 10 0', c, 1.8);
const ancora: Charge = c => s('M0-12V16M-8-6H8M-15 4Q-13 16 0 17 13 16 15 4', c, 3.4) + `<circle cy="-16" r="4" fill="none" stroke="${c}" stroke-width="3"/>` + p('M-19 8l4-8 5 7zM19 8l-4-8-5 7z', c);
const conero: Charge = (c, d) => p('M-20 9V-12Q-12-18-5-13L2-7 7 1 9 9z', c) + p('M10 9l2-9 3 9zM15 9l1.500-6 2.500 6z', c) + s('M-14-9L-10 8M-7-9L-2 8M-1-4L4 8', d, 1.3) + waves(13, c) + `<circle cx="13" cy="-13" r="4" fill="${c}"/>`;
const torriTre: Charge = (c, d) => p('M-17-8h8V18h-8zM-4-19h8V18h-8zM9-12h8V18H9zM-20 14h40v4h-40z', c) + merlons(-17, -12, 2, c, 3, 2) + merlons(9, -16, 2, c, 3, 2) + p('M-4-19L0-24 4-19z', c) + s('M-17 0h8M-17 6h8M-4-8h8M-4 0h8M-4 8h8M9-3h8M9 5h8', d, 1.1) + p('M-14-5h2v3h-2zM-1-15h2v4h-2zM12-9h2v3h-2z', d);
const basilica: Charge = (c, d) => p('M-11-6L0-16 11-6V18h-22zM-19 2l8-4V18h-8zM19 2l-8-4V18h8zM-19-12h6V0h-6z', c) + `<circle cy="-5" r="3.600" fill="${d}"/><circle cy="-5" r="1.300" fill="${c}"/>` + p(arch(-3, 18, 6, 10) + arch(-16.5, 18, 3.4, 7) + arch(13, 18, 3.4, 7) + arch(-8.5, 6, 2.4, 4) + arch(6, 6, 2.4, 4), d);
const arco: Charge = (c, d) => p('M-18-18h36V18h-36zM-20-19h40v3h-40zM-20-8h40v2.500h-40z', c) + p(arch(-6.5, 18, 13, 21) + 'M-10-14h20v4h-20z', d) + s('M-14.500-5V18M-10.500-5V18M14.500-5V18M10.500-5V18', d, 1.2);
const etna: Charge = (c, d) => p('M-20 16L-5-6-2-4 2-5 5-7 20 16z', c) + p('M-9-11a4 4 0 0 1 4-6 5 5 0 0 1 9-2 5 5 0 0 1 6 6q-1 4-6 3L1-8-3-9q-4 1-6-2z', c) + s('M0-4L-2 3 2 7-1 13M4-3L8 5 7 9', d, 1.8) + s('M-20 18.500h40', c, 2);
const colonna: Charge = (c, d) => p('M-9-18H9v3H-9zM-7-15H7l-2 4H-5zM-5-11H5L6 12H-6zM-9 12H9v3H-9z', c) + s('M-2.500-10L-3 11M0-10V11M2.500-10L3 11', d, 1.1) + s('M-20 18q5-3 10 0t10 0 10 0 10 0', c, 2.2) + `<circle cx="14" cy="-9" r="4.500" fill="${c}"/>`;
const fiasco: Charge = (c, d) => p('M-2.500-21h5v10q0 4 4 7Q11 0 10 7 9 17 0 18T-10 7Q-11 0-6.500-4q4-3 4-7z', c) + s('M-9.500 4H9.500M-9.500 9H9.500M-8 14H8', d, 1.5) + s('M-6 0q-2 2-2 4', d, 1.4) + s('M14 17V8M10 0h8q0 8-4 8t-4-8M10 17h8M-18 17h6M-15 17v-8M-18 1h6q0 8-3 8t-3-8', c, 1.4);
const terrazza: Charge = (c, d) => p(times(4, r => times(5, i => (i + r) % 2 ? '' : `M${-19 + i * 7.6 - r * 0} ${2 + r * 4}h7.600v4h-7.600z`)), c) + p('M-20-4h40v2.500h-40zM-20 0h40v2h-40z', c) + p(times(8, i => `M${-18.5 + i * 5} -1.500h2v2h-2z`), c) + s('M-20-9q5-4 10 0t10 0 10 0 10 0', c, 2) + `<circle cy="-16" r="4.500" fill="${c}"/>` + (d ? '' : '');
const spada: Charge = (c, d) => `<g transform="rotate(-18)">${p('M-20 0L-4-3Q4-7 11-3L18-9q-2 6 0 8 0 6 3 9L11 3Q3 7-4 3z', c)}${p('M0-5q2-8 7-8-3 5-1 9z', c)}<circle cx="-3" cy="-0.500" r="1.200" fill="${d}"/>${s('M1-2q2 2 0 4', d, 1.2)}</g>${waves(14, c, 1)}`;
const cupole: Charge = (c, d) => p('M-19-2a6 7 0 0 1 12 0zM-6-2a6 7 0 0 1 12 0zM7-2a6 7 0 0 1 12 0zM-20-1h40v3h-40zM-19 2h38v16h-38z', c) + p(arch(-15.5, 18, 5, 12) + arch(-2.5, 18, 5, 12) + arch(10.5, 18, 5, 12), d) + s('M-13-9v-4M0-9v-4M13-9v-4', c, 1.4) + s('M-19 5h38', d, 1);
const fontana: Charge = (c, d) => p('M-20 9h40l-2 9h-36zM-12-1h24l-2 7h-20zM-2-10h4V9h-4zM-6-11H6l-2 3h-8z', c) + s('M0-12q-7-8-12 4M0-12q7-8 12 4M0-12v-8', c, 1.6) + s('M-13 10v7M-6 10v7M0 10v7M6 10v7M13 10v7M-6 0v5M0 0v5M6 0v5', d, 1.1);
const ponteMare: Charge = c => p('M-1.500-22h3L4 12H1L0-10-1 12h-3z', c) + s(times(6, i => `M0 ${-19 + i * 3}L${-19 + i * 2.7} 7M0 ${-19 + i * 3}L${19 - i * 2.7} 7`), c, 1) + s('M-20 9Q0 4 20 9', c, 2.6) + waves(14, c, 1);
const pendente: Charge = (c, d) => `<g transform="rotate(9 0 18)">${p('M-5-21H5v5H-5zM-7-16H7V13H-7zM-8 13H8v5H-8z', c)}${s('M-7-11H7M-7-6H7M-7-1H7M-7 4H7M-7 9H7', d, 1)}${p(times(5, r => times(4, i => `M${-5.6 + i * 3.1} ${-11.8 + r * 5}v-2.400h1.700v2.400z`)) + arch(-1.6, 18, 3.2, 4), d)}</g>${s('M-19 18h38', c, 2)}`;
const bergamotto: Charge = (c, d) => `<circle cy="2" r="15" fill="${c}"/><circle cy="2" r="12.500" fill="${d}"/>` + times(8, i => `<path d="M0-1.500L-4-10.500Q0-13 4-10.500z" transform="translate(0 2) rotate(${i * 45})" fill="${c}"/>`) + p('M2-13q4-9 14-7-3 9-14 7z', c) + s('M4-14l8-4', d, 1);
const arechi: Charge = (c, d) => p('M-20 9Q-8-4 0-4T20 9z', c) + p('M-10-3v-8h20v8zM-13-17h6V0h-6zM7-15h6V0H7z', c) + merlons(-13, -20, 2, c, 2.4, 1.2) + merlons(7, -18, 2, c, 2.4, 1.2) + merlons(-5, -14, 3, c, 2.4, 1.6) + p('M-10.500-12h1.800v3h-1.800zM9-10h1.800v3H9z' + arch(-1.8, -3, 3.6, 5), d) + waves(13, c);
const mangia: Charge = (c, d) => p('M-2.500-14h5V6h-5zM-5-19H5v5H-5zM-3-23h6v4h-6zM-19 4h38v14h-38z', c) + merlons(-19, 0.5, 3, c, 3, 2.4) + merlons(5, 0.5, 3, c, 3, 2.4) + p(times(5, i => arch(-17 + i * 7.2, 18, 4.6, 8)) + 'M-1.500-18h3v3h-3z', d);

const W = '#ffffff', K = '#111111';
export const crests: Record<string, string> = {
  modena: make('heater', 'pale', ['#f7cf1d', '#1c4a9c', '#1c4a9c', '#f7cf1d'], ghirlandina), verona: make('round', 'ring', ['#1d3f8f', '#f5cf2a', '#f5cf2a', '#1d3f8f'], arena),
  chievo: make('square', 'base', ['#f3d23a', '#2456b0', '#2456b0', W], diga), brescia: make('oval', 'base', ['#1f5fc4', W, W, '#0d3a86'], castelloBs),
  cremona: make('spade', 'bend', ['#c4202c', W, '#a3a8ae', '#c4202c'], violino), vicenza: make('hex', 'ring', [W, '#cf1f2b', '#cf1f2b', W], rotonda),
  piacenza: make('heater', 'chief', ['#c8202d', W, W, '#c8202d'], gotico), carpi: make('square', 'bend', [W, '#a81722', W, '#c8202d'], portici),
  novara: make('spade', 'chief', ['#2b86d6', W, '#2b86d6', '#0f4f8a'], gaudenzio), treviso: make('round', 'bend', [W, '#2787b0', '#79c0ea', W], mulino),
  cesena: make('hex', 'base', [W, K, K, W], libro), ferrara: make('heater', 'ring', ['#2878b5', W, '#4aa3e0', W], estense),
  'genova-blu': make('oval', 'base', ['#1a4fa8', W, '#c8202d', W], galeone), spezia: make('spade', 'pale', [K, W, W, K], ancora),
  ancona: make('round', 'bend', ['#c4202c', W, '#c4202c', W], conero), ascoli: make('hex', 'chief', [W, K, K, W], torriTre),
  bari: make('oval', 'pale', [W, '#cf1f2b', '#cf1f2b', W], basilica), benevento: make('square', 'chief', ['#b51f2a', '#f2c12e', '#f2c12e', '#b51f2a'], arco),
  catania: make('heater', 'pale', ['#3c9be0', '#7d101a', '#d0222e', '#3c9be0'], etna), crotone: make('oval', 'ring', ['#1d3f8c', W, '#c4202e', '#1d3f8c'], colonna),
  empoli: make('hex', 'bend', ['#1f78c8', W, '#1f78c8', '#0d4c86'], fiasco), livorno: make('square', 'base', ['#8a1838', W, '#5c0c22', W], terrazza),
  messina: make('spade', 'base', ['#f2c12e', '#b51f2a', '#b51f2a', W], spada), palermo: make('round', 'ring', ['#f2a0bf', K, K, '#f2a0bf'], cupole),
  perugia: make('heater', 'base', ['#c8202d', W, W, '#8f101b'], fontana), pescara: make('square', 'ring', [W, '#2388c9', '#2f9be0', W], ponteMare),
  pisa: make('oval', 'chief', ['#0a0a0a', '#8db8ff', '#2f6fd0', '#0a0a0a'], pendente), reggio: make('hex', 'base', ['#8a1838', W, W, '#5c0c22'], bergamotto),
  salerno: make('round', 'bend', ['#7d1d30', W, '#7d1d30', '#4d0e1b'], arechi), siena: make('square', 'pale', [W, K, K, W], mangia),
};
