import type {ComponentChildren, VNode} from 'preact';
import {chance, Clip, curve, f, Marks, n, on, poly, ring, type P} from './draw';
import {Line, sweep, Toon} from './ink';

// ---- Coro sintetico (ADR 0025, 0026): the world of singing synthesizers. Each picture keeps the drawing technique of its video, never a
// character, a frame or a logo. Drawn upright, in the shape of a phone, to be seen whole behind the page. The Shop shows their middle band:
// the subject passes there too.
export const TW = 180, TH = 390;
const pickOf = <T,>(list: readonly T[], q: number): T => list[Math.min(list.length - 1, Math.max(0, Math.floor(q * list.length)))]!;
/** A sheet of flat triangles, the way low-poly models are painted; the thin stroke closes the seams. */
const facets = (seed: number, step: number, color: (x: number, y: number, chance: number) => string, y0 = 0, y1 = TH) => {
  const r = chance(seed), m = new Marks(), cols = Math.ceil(TW / step) + 1, rows = Math.ceil((y1 - y0) / step) + 1;
  const at = n(rows + 1).map(j => n(cols + 1).map(i => [(i - 0.5) * step + (r() - 0.5) * step * 0.7, y0 + (j - 0.5) * step + (r() - 0.5) * step * 0.7] as P));
  for (const j of n(rows)) for (const i of n(cols)) { const a = at[j]![i]!, b = at[j]![i + 1]!, c = at[j + 1]![i + 1]!, d = at[j + 1]![i]!;
    for (const t of r() < 0.5 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]]) m.add(color((t[0]![0] + t[1]![0] + t[2]![0]) / 3, (t[0]![1] + t[1]![1] + t[2]![1]) / 3, r()), poly(t)); }
  return [...m.by].map(([c, d]) => <path key={c} d={d.join('')} fill={c} stroke={c} stroke-width=".6" />);
};
const spark = (x: number, y: number, s: number) => poly([[x, y - s * 1.8], [x + s, y], [x, y + s * 1.8], [x - s, y]]);
/** Half a globe seen from the front, cut in facets: corners by column and row. */
const globe = (x: number, y: number, R: number, lon: number, lat: number) => (u: number, v: number): P => { const t = (v / lat - 0.5) * Math.PI, s = (u / lon - 0.5) * Math.PI; return [x + R * Math.cos(t) * Math.sin(s), y + R * Math.sin(t)]; };
const place = (x: number, y: number, s: number, tilt: number, body: ComponentChildren) => <g key={`${f(x)}-${f(y)}`} transform={`translate(${f(x)} ${f(y)}) rotate(${f(tilt)}) scale(${f(s)})`}>{body}</g>;
const HEART = 'M0 9C-15-1-10-13 0-5 10-13 15-1 0 9z', BUBBLE = 'M-15-11H15Q20-11 20-6V6Q20 11 15 11H-2L-9 18-9 11H-15Q-20 11-20 6V-6Q-20-11-15-11z';
const page = (c: string) => <path d="M0 0h180v390H0z" fill={c} />;
const box = (x: number, y: number, w: number, h: number, q = Math.min(w, h) / 2) => `M${f(x + q)} ${f(y)}h${f(w - 2 * q)}a${f(q)} ${f(q)} 0 0 1 ${f(q)} ${f(q)}v${f(h - 2 * q)}a${f(q)} ${f(q)} 0 0 1 ${f(-q)} ${f(q)}h${f(2 * q - w)}a${f(q)} ${f(q)} 0 0 1 ${f(-q)} ${f(-q)}v${f(2 * q - h)}a${f(q)} ${f(q)} 0 0 1 ${f(q)} ${f(-q)}z`;
const stars = (list: readonly (readonly [number, number, number])[]) => list.map(([x, y, s]) => `M${x} ${f(y - s)}Q${x} ${y} ${f(x + s)} ${y} ${x} ${y} ${x} ${f(y + s)} ${x} ${y} ${f(x - s)} ${y} ${x} ${y} ${x} ${f(y - s)}z`).join('');

function Straordinari() {
  // Low-poly and stickers. Working late: night in the window, the desk by day, a few things on it cut out with a white edge.
  const sticker = (x: number, y: number, s: number, tilt: number, edge: string, body: ComponentChildren) => place(x, y, s, tilt, <><path d={edge} fill="#fffaf0" stroke="#fffaf0" stroke-width="7" stroke-linejoin="round" />{body}</>);
  const dial = (R: number) => poly(n(12).map(i => on(0, 0, R, i * Math.PI / 6)));
  const coin = (x: number, y: number, s: number) => { const edge = poly(n(10).map(i => on(0, 0, 12, i * Math.PI / 5))); return sticker(x, y, s, 0, edge, <><path d={edge} fill="#d99a34" /><path d={poly(n(6).map(i => on(0, 0, 12, Math.PI * 0.8 + i * Math.PI / 5)))} fill="#f2c65c" /><path d={poly(n(10).map(i => on(0, 0, 7, i * Math.PI / 5)))} fill="#fbe09a" /></>); };
  const letter = (x: number, y: number, s: number, tilt: number) => sticker(x, y, s, tilt, 'M-22-14H22V14H-22z', <><path d="M-22-14H22V14H-22z" fill="#a82c54" /><path d="M-22 14L0-2 22 14z" fill="#8c2144" /><path d="M-22-14H22L0 6z" fill="#d2527a" /></>);
  const mug = 'M-13-14H11V14H-11zM11-8L20-6 19 6 11 8z', pointer = 'M0 0L0 27 7 21 12 32 18 29 13 19 22 18z', clock = dial(21) + 'M-19-16L-10-25-5-20-15-11zM19-16L10-25 5-20 15-11zM-14 15L-18 25-11 21zM14 15L18 25 11 21z';
  return <>{facets(5, 46, (_, y, q) => pickOf(['#e6b863', '#ebc170', '#f0ca7e'], 1 - y / TH + (q - 0.5) * 0.35))}
    <path d="M12 12H168V156H12z" fill="#fffaf0" /><Clip id="w" d="M22 22H86V80H22zM94 22H158V80H94zM22 88H86V146H22zM94 88H158V146H94z">{facets(9, 40, (_, y, q) => pickOf(['#2f4a80', '#273d6e', '#1f315b'], y / 156 + (q - 0.5) * 0.3), 0, 160)}<path d={stars([[38, 40, 5], [66, 62, 3.5], [44, 112, 4], [72, 130, 5], [108, 118, 5], [142, 104, 3.5], [104, 36, 3.5], [128, 134, 3]])} fill="#f6d58a" />
      <g transform="translate(132 52) rotate(14) scale(.86)"><path d="M4-28L-14-24-26-8-25 10-13 24 6 28 20 20 5 15-5 3-6-11 1-22z" fill="#fff0c4" /><path d="M-26-8L-25 10-13 24-5 3-6-11z" fill="#f0d99c" /><path d="M-13 24L6 28 20 20 5 15-5 3z" fill="#dcc07c" /></g></Clip><path d="M6 156H174V166H6z" fill="#fffaf0" /><path d="M6 166H174V171H6z" fill="#cf9a45" />
    {sticker(66, 210, 1.7, -6, clock, <><path d={clock} fill="#8c2144" /><path d={dial(21)} fill="#b8325c" /><path d={poly(n(7).map(i => on(0, 0, 21, Math.PI * 0.83 + i * Math.PI / 6)))} fill="#d9527a" /><path d={dial(15)} fill="#fffaf0" /><Line d={n(4).map(i => `M${on(0, 0, 12.5, i * Math.PI / 2).map(f).join(' ')}L${on(0, 0, 10.5, i * Math.PI / 2).map(f).join(' ')}`).join('')} c="#1f315b" w={2} /><Line d="M4-9L0 0-6-5" c="#1f315b" w={2.6} /></>)}
    {sticker(140, 200, 1.35, 4, mug, <><path d="M11-8L20-6 19 6 11 8 11 4 15 3 15.5-3 11-4z" fill="#56758d" /><path d="M-13-14H11V14H-11z" fill="#8fa9bd" /><path d="M-13-14H-3L-4 14H-11z" fill="#b9cddb" /><path d="M-13-14H11L9-9H-11z" fill="#4a2a22" /></>)}
    {letter(48, 290, 1.4, -9)}{letter(128, 278, 1.25, 11)}{letter(112, 346, 1.6, -5)}{letter(30, 356, 1.15, 14)}{coin(86, 262, 0.95)}{coin(168, 320, 1)}{coin(72, 322, 0.85)}{coin(66, 376, 1)}{coin(164, 376, 0.9)}{sticker(90, 296, 1.1, -8, pointer, <><path d={pointer} fill="#1f315b" /><path d="M0 0L0 27 7 21 9 15z" fill="#34508a" /></>)}</>;
}

function Pista() {
  // Low-poly under coloured light. A dance floor with nobody left on it: a mirror ball and one loud colour after another.
  const x = 90, y = 178, R = 46, k = '#1c161c', light = new Marks(), rays = [['#f2e02c', '#d3be1e'], ['#f28a22', '#d06f18'], ['#e82bc4', '#b81fa0'], ['#62d13a', '#45a82a']] as const;
  for (const i of n(16)) { const a = i * Math.PI / 8 + 0.1, b = a + Math.PI / 8 * 0.62, m = (a + b) / 2; light.add(rays[i % 4]![0], poly([[x, y], on(x, y, 320, a), on(x, y, 320, m)])); light.add(rays[i % 4]![1], poly([[x, y], on(x, y, 320, m), on(x, y, 320, b)])); }
  const floor = new Marks(), rows = [290, 298, 310, 328, 354, 392], at = (i: number, yy: number): P => [x + (i - 5) * (16 + (yy - 290) * 0.36), yy];
  for (const j of n(rows.length - 1)) for (const i of n(10)) floor.add((i + j) % 2 ? '#2f2630' : rays[(i + j * 3) % 8 >> 1]![0], poly([at(i, rows[j]!), at(i + 1, rows[j]!), at(i + 1, rows[j + 1]!), at(i, rows[j + 1]!)]));
  const ball = new Marks(), greys = ['#ffffff', '#e4dce6', '#c0b5c5', '#968a9d', '#6d6175'], lat = 8, lon = 10, p = globe(x, y, R, lon, lat);
  for (const j of n(lat)) for (const i of n(lon)) ball.add((i * 5 + j * 3) % 11 === 4 ? rays[(i + j) % 4]![0] : pickOf(greys, (i / lon) * 0.6 + (j / lat) * 0.5 - 0.08), poly([p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)]));
  return <>{page(k)}{light.fill()}<path d="M0 286h180v104H0z" fill={k} />{floor.fill()}<Line d={`M${x} 0V${y - R}`} c={k} w={5} /><path d={box(x - 9, y - R - 9, 18, 12, 2)} fill={k} /><path d={ring(x, y, R + 4)} fill={k} /><g stroke={k} stroke-width="1.2" stroke-linejoin="round">{ball.fill()}</g>
    <path d={stars([[60, 146, 11], [122, 204, 8], [30, 92, 8], [150, 112, 9], [146, 250, 8], [36, 254, 9], [118, 58, 7]])} fill="#ffffff" /></>;
}

function Celeste() {
  // Parchment and pen. The paperwork of the heavens: a planet with its forms in orbit, and a sheet waiting to be signed.
  const px = 96, py = 150, R = 40, planet = new Marks(), tones = ['#f0d08a', '#dfb060', '#c48a42', '#9c6532', '#6f4327'], p = globe(px, py, R, 6, 5);
  for (const j of n(5)) for (const i of n(6)) { const q = (i / 6) * 0.6 + (j / 5) * 0.45; planet.add(pickOf(tones, q), poly([p(i, j), p(i + 1, j), p(i, j + 1)])); planet.add(pickOf(tones, q + 0.12), poly([p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)])); }
  const form = (a: number) => { const u = px + Math.cos(a) * 72, v = py + Math.sin(a) * 20 - Math.cos(a) * 20, s = 0.9 + Math.sin(a) * 0.22; return place(u, v, s, Math.cos(a) * 14, <><path d="M-8-11H8V11H-8z" fill="#fff6d6" /><path d="M-8 3H8V11H-8z" fill="#e6d49a" /><Line d="M-4-6H4M-4-2H4M-4 2H1" c="#6b4226" w={1.5} /></>); };
  const orbit = n(12).map(i => i * Math.PI / 6 + 0.12), wave = (x: number, y: number, count: number) => `M${x} ${y}${n(count).map(() => 'q3-6 6 0t6 0').join('')}`;
  return <>{page('#14121c')}<path d={n(30).map(i => ring((i * 67 + 13) % 176 + 2, (i * 41 + 9) % 226, i % 3 ? 0.8 : 1.3)).join('')} fill="#fbf3cf" /><path d={stars([[34, 44, 8], [146, 70, 9], [88, 28, 6], [22, 200, 6], [164, 196, 7]])} fill="#fff6d6" />
    {orbit.filter(a => Math.sin(a) < 0).map(form)}{planet.fill()}{orbit.filter(a => Math.sin(a) >= 0).map(form)}
    <path d="M0 246Q28 230 58 240T120 238 180 244V390H0z" fill="#d9bd6c" /><path d="M0 251Q28 235 58 245T120 243 180 249V390H0z" fill="#f5e7ab" />
    <Line d={wave(86, 280, 6) + wave(86, 298, 5) + wave(24, 338, 6) + wave(24, 356, 7) + wave(24, 374, 5)} c="#6b4226" w={2.4} />
    <g transform="translate(50 232) rotate(20) scale(1.35)"><path d="M0 40Q-14 16-13-12-11-34 4-48 6-20 0 40z" fill="#c9d2df" /><path d="M0 40Q12 14 14-10 14-32 4-48 0-20 0 40z" fill="#8f9bb0" /><Line d="M3-40Q0 0-1 52" c="#fff6d6" w={2} /><Line d="M-11-6L-5-9M10 4L4 1" c="#14121c" w={1.6} /></g>
    <path d="M16 288H44L52 300V322H8V300z" fill="#34507f" /><path d="M16 288H26L22 300V322H8V300z" fill="#4f70a8" /><path d={box(19, 279, 22, 11, 2)} fill="#c08a3e" />
    <g transform="translate(142 340) scale(1.9)"><path d="M-6 6L-9 22-3 18 0 22 3 18 9 22 6 6z" fill="#8a2436" /><path d={n(12).map(i => { const [u, v] = on(0, 0, 10, i * Math.PI / 6); return ring(u, v, 3.4); }).join('') + ring(0, 0, 11)} fill="#b8324a" /><path d={ring(0, 0, 8)} fill="#d9566a" /><path d={stars([[0, 0, 6]])} fill="#8a2436" /></g></>;
}

function Spartito() {
  // The screen of the editor. A song falling towards the keys, and the bend of the voice drawn down through it.
  const lane = 15, keys = 300, notes = [[5, -6, 40], [7, 38, 28], [9, 70, 44], [6, 118, 34], [4, 156, 50], [7, 210, 30], [8, 244, 52]] as const, second = [[2, 20, 34], [10, 24, 30], [1, 92, 40], [3, 206, 28], [10, 160, 46], [2, 250, 34]] as const;
  const note = (list: readonly (readonly [number, number, number])[]) => list.map(([a, b, h]) => box(a * lane + 1.5, b, 12, h, 4)).join('');
  const voice = curve(notes.flatMap(([a, b, h]): P[] => [[a * lane + 7.5, b + h * 0.18], [a * lane + 7.5, b + h * 0.82]]));
  return <>{page('#0e2f36')}<path d={[1, 3, 6, 8, 10].map(i => `M${i * lane} 0h${lane}v${keys}h${-lane}z`).join('')} fill="#0b272d" /><Line d={n(8).map(i => `M0 ${i * 40 + 18}h180`).join('')} c="#235059" w={1.2} />
    <path d={note(second)} fill="#1f666b" /><path d={note(notes)} fill="#35b5ac" /><path d={note([notes[2], notes[5]])} fill="#f2894e" /><Line d={voice} c="#0e2f36" w={7} /><Line d={voice} c="#fff3d6" w={3.4} />
    <path d={`M0 ${keys - 4}h180v5H0z`} fill="#f2894e" /><path d={`M0 ${keys + 1}h180v56H0z`} fill="#e6f1f0" /><path d={`M120 ${keys + 1}h15v56h-15z`} fill="#7fd6cd" /><Line d={n(11).map(i => `M${i * 15 + 15} ${keys + 1}v56`).join('')} c="#8fb0b1" w={1.2} /><path d={[0, 1, 3, 4, 5, 7, 8, 10].map(i => `M${i * 15 + 10.5} ${keys + 1}h9v31a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2z`).join('')} fill="#12282c" />
    <path d={`M0 ${keys + 57}h180v40H0z`} fill="#0a2127" /><path d={n(18).map(i => { const h = 6 + 18 * Math.abs(Math.sin(i * 0.9 + 0.6)); return box(i * 10 + 2.5, 380 - h, 5, h, 2.5); }).join('')} fill="#2f8f93" /></>;
}

function Palco() {
  // Light and nothing else. The concert from the back rows: tall beams, and glow sticks coming up to us. No one on stage.
  const tones = ['#4fd6d0', '#f5d04a', '#f06a9b', '#4fd6d0', '#f58a3c'], tall = [44, 76, 104, 128, 104, 76, 44], beam = (x: number, to: number, w: number, c: string) => <path key={x} d={poly([[x - 3, 40], [x + 3, 40], [to + w, 226], [to - w, 226]])} fill={c} opacity=".55" />;
  const sticks = [[246, 16, 9, 2.2], [260, 14, 12, 2.7], [278, 12, 16, 3.3], [301, 10, 21, 4.2], [332, 8, 28, 5.4], [374, 7, 36, 7]] as const;
  return <>{page('#12123a')}<path d={poly([[16, 222], [34, 72], [146, 72], [164, 222]])} fill="#1f2163" /><path d={n(7).map(i => box(41 + i * 14.4, 212 - tall[i]!, 11, tall[i]! + 4, 2)).join('')} fill="#4549b0" /><path d={n(7).map(i => box(41 + i * 14.4, 212 - tall[i]!, 11, 6, 2)).join('')} fill="#aab1ff" />
    {beam(24, 52, 20, '#3a86b8')}{beam(68, 26, 20, '#a04fb0')}{beam(112, 154, 20, '#a04fb0')}{beam(156, 128, 20, '#3a86b8')}{beam(90, 90, 24, '#3fb0ac')}
    <path d="M0 18h180v5H0zM0 31h180v4H0z" fill="#5a62b8" /><Line d={n(12).map(i => `M${i * 15} ${i % 2 ? 22 : 32}L${i * 15 + 15} ${i % 2 ? 32 : 22}`).join('')} c="#5a62b8" w={1.8} /><path d={[24, 68, 90, 112, 156].map(x => `M${x - 6} 33h12l-2.5 10h-7z`).join('')} fill="#eef4ff" />
    <path d="M10 212h160l10 12H0z" fill="#3a3f9e" /><path d="M0 222h180v7H0z" fill="#aab1ff" /><path d="M0 229h180v161H0z" fill="#0d0d2e" />
    {sticks.map(([y, count, len, w], j) => { const m = new Map<string, string>(); for (const i of n(count + 1)) { const x = (i + (j % 2) * 0.5) * 180 / count, a = Math.sin(i * 2.3 + j) * 0.32, c = tones[(i * 2 + j) % 5]!; m.set(c, `${m.get(c) ?? ''}M${f(x)} ${f(y + Math.sin(i * 1.7 + j) * 4)}l${f(Math.sin(a) * len)} ${f(-Math.cos(a) * len)}`); } return <g key={y}>{[...m].map(([c, d]) => <Line key={c} d={d} c={c} w={w} />)}</g>; })}</>;
}

function Interferenza() {
  // Bad reception. One play sign cut in a few strips, its colours slipped apart.
  const cx = 90, cy = 195, R = 64, cuts = [[131, 157, 0], [157, 169, 18], [169, 201, 0], [201, 211, -20], [211, 235, 0], [235, 245, 14], [245, 259, 0]] as const;
  const sign = (dx: number, c: string, hole: boolean) => <g key={c}>{cuts.map(([a, b, off], i) => <g key={a}><clipPath id={`${hole ? 'h' : c.slice(1)}${i}`}><path d={`M0 ${a}h180v${b - a}H0z`} /></clipPath><g clip-path={`url(#${hole ? 'h' : c.slice(1)}${i})`}><path d={hole ? `M${cx - 20 + off} ${cy - 34}L${cx + 38 + off} ${cy} ${cx - 20 + off} ${cy + 34}z` : ring(cx + off + dx, cy, R)} fill={c} /></g></g>)}</g>;
  const bars = (c: string, list: readonly (readonly [number, number, number, number])[]) => <path d={list.map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h${-w}z`).join('')} fill={c} />;
  return <>{page('#1a1420')}<path d={n(20).map(i => `M0 ${i * 20}h180v10H0z`).join('')} fill="#221a2b" />{bars('#3b2d4c', [[0, 40, 96, 10], [60, 60, 120, 10], [0, 100, 60, 10], [110, 300, 70, 10], [0, 320, 120, 10], [40, 360, 140, 10]])}{bars('#3fc3cf', [[24, 50, 44, 5], [120, 90, 60, 5], [0, 290, 52, 5], [96, 350, 40, 5]])}{bars('#e23d63', [[96, 40, 30, 10], [0, 80, 36, 5], [128, 310, 52, 5], [20, 340, 60, 10]])}{bars('#f2b441', [[140, 70, 24, 5], [60, 330, 30, 5]])}
    {sign(-9, '#3fc3cf', false)}{sign(9, '#e23d63', false)}{sign(0, '#f4eef2', false)}{sign(0, '#1a1420', true)}</>;
}

function Diretta() {
  // Loud pop: flat colour, one blue outline, dots. On air alone, and the chat floating up.
  const k = '#2a1cb0', x = 90, y = 194, bubble = (u: number, v: number, s: number, tilt: number, c: string, body: ComponentChildren) => place(u, v, s, tilt, <><path d={BUBBLE} fill={k} transform="translate(2.5 3)" /><Toon d={BUBBLE} c={c} k={k} w={2.6} />{body}</>), heart = (c: string, s = 0.72) => <g transform={`scale(${s})`}><Toon d={HEART} c={c} k={k} w={3} /></g>;
  return <>{page('#f2586b')}<path d={n(19).map(j => n(10).map(i => ring((i - 0.25 + (j % 2) / 2) * 20, j * 22, 4.6)).join('')).join('')} fill="#e2405f" />
    <path d={n(16).map(i => { const a = i * Math.PI / 8; return poly([on(x, y, 60, a - 0.09), on(x, y, 60, a + 0.09), on(x, y, i % 2 ? 84 : 96, a)]); }).join('')} fill="#ffe14a" />
    <Toon d={ring(x, y, 62)} c="#fff3c4" k={k} w={4} /><path d={n(16).map(i => ring(...on(x, y, 53, i * Math.PI / 8), 3)).join('')} fill="#f7c84c" /><Toon d={ring(x, y, 44)} c="#8a45e6" k={k} w={3.4} />
    <Toon d="M84 236H96V330H84z" c="#2fc0e0" k={k} w={3.4} /><Line d="M61 190v14a29 29 0 0 0 58 0v-14" c={k} w={11} /><Line d="M61 190v14a29 29 0 0 0 58 0v-14" c="#2fc0e0" w={5} />
    <Toon d={box(69, 146, 42, 76, 21)} c="#ff6fb6" k={k} w={3.8}><path d="M69 184H111V201a21 21 0 0 1-42 0z" fill="#e03f97" /></Toon><Line d="M72 160H108M70 171H110M83 149V180M97 149V180" c={k} w={2} /><Line d="M69 184H111" c={k} w={3.8} /><Toon d={ring(90, 200, 5)} c="#ffe14a" k={k} w={2.4} />
    {bubble(42, 104, 1.25, -7, '#ffe14a', heart('#f2385f'))}{bubble(136, 92, 1.25, 7, '#ffffff', <path d={ring(-9, 0, 2.8) + ring(0, 0, 2.8) + ring(9, 0, 2.8)} fill={k} />)}{bubble(84, 46, 1.05, -3, '#5fd6f0', <Line d="M-10 3V-3M-5 6V-6M0 3V-3M5 7V-7M10 3V-3" c={k} w={2.8} />)}{bubble(152, 282, 1, 9, '#5fd6f0', heart('#ffe14a'))}{bubble(30, 288, 1, -9, '#ffffff', heart('#ff6fb6'))}
    {place(24, 52, 0.8, -14, heart('#ffffff', 1))}{place(156, 40, 0.75, 14, heart('#ffe14a', 1))}
    <path d="M0 326H180V390H0z" fill="#6a35d0" /><path d="M0 326H180V334H0z" fill="#8f5cf0" /><Line d="M0 326H180" c={k} w={3.6} /><Line d={n(6).map(i => `M${20 + i * 28} 346v30`).join('')} c={k} w={4.4} />{n(6).map(i => <Toon key={i} d={box(12 + i * 28, 346 + [16, 6, 20, 10, 18, 4][i]!, 16, 10, 3)} c={['#ff6fb6', '#ffe14a', '#5fd6f0'][i % 3]!} k={k} w={2.6} />)}</>;
}

function Piccioni() {
  // Cartoons cut out over a calm park: sky, a bare branch, pigeons with eyes too big for their heads.
  const k = '#1f1b2a', BODY = 'M-20 8Q-14-7-1-9 2-18 10-19 18-19 18-11 17-1 11 5 4 10-6 10L-22 14Q-25 12-20 8z', WING = 'M-13 3Q-5-6 6-3 6 5-4 8L-20 11Q-18 6-13 3z', BEAK = 'M17-13Q21-12.5 24-9 20-8 17-8.500z';
  const pigeon = (x: number, y: number, s: number, flip: boolean, c: readonly [string, string, string], look: number) => <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}><Line d="M-1 9V16M-4 16H3M6 8V16M3 16H10" c="#ee5a3c" w={2} />
    <Toon d={BODY} c={c[0]} k={k} w={2.2}><path d="M-1-9Q2-18 10-19 18-19 18-11 17.5-8 16-5 6-3-1-9z" fill={c[1]} /><path d="M-1-9Q6-3 16-5 15-1 13 2 4 2-3-5-3-8-1-9z" fill="#3fb08c" /></Toon><Toon d={WING} c={c[2]} k={k} w={1.8} /><Line d="M-13 7L-4 3" c={k} w={1.6} /><Toon d={BEAK} c="#f2b632" k={k} w={1.6} /><Toon d={ring(12, -13, 4.4)} c="#ffffff" k={k} w={1.6} /><circle cx={12 + look} cy="-12.8" r="2" fill={k} /></g>;
  const feather = (x: number, y: number, s: number, tilt: number, c: string) => place(x, y, s, tilt, <><Toon d="M0 16Q-9 4-5-8-3-15 1-19 6-14 7-7 8 5 0 16z" c={c} k={k} w={2.2} /><Line d="M1-12L0 25" c={k} w={2} /></>);
  const cloud = (x: number, y: number, s: number) => <path key={x} transform={`translate(${x} ${y}) scale(${s})`} d="M-30 10a9 9 0 0 1 3-17 14 14 0 0 1 25-7 12 12 0 0 1 20 5 10 10 0 0 1 11 19z" fill="#ffffff" />, block = (x: number, y: number, w: number, cols: number) => <g key={x}><path d={`M${x} ${y}h${w}V320h${-w}z`} fill="#a9c1d6" /><path d={n(6).map(j => n(cols).map(i => `M${f(x + 5 + i * (w - 5) / cols)} ${y + 8 + j * 13}h4v6h-4z`).join('')).join('')} fill="#d6e4ef" /></g>;
  const grey = ['#bcc6d4', '#5f6a80', '#8d99ad'] as const, brown = ['#d8b48c', '#7a5642', '#ad8258'] as const, white = ['#fbf8f0', '#dcd7cb', '#d2d3ce'] as const;
  return <>{page('#9fc8ea')}<path d="M0 110H180V390H0z" fill="#b4d5f0" /><path d="M0 190H180V390H0z" fill="#c9e2f5" />{cloud(46, 62, 1)}{cloud(142, 118, 0.8)}
    {block(6, 232, 30, 3)}{block(42, 206, 24, 2)}{block(72, 244, 34, 3)}{block(112, 220, 24, 2)}{block(142, 238, 38, 3)}
    <path d="M0 306a16 16 0 0 1 26-10 18 18 0 0 1 32-4 16 16 0 0 1 28 2 18 18 0 0 1 34-2 16 16 0 0 1 30 4 17 17 0 0 1 30 8V330H0z" fill="#5d9950" /><path d="M0 312Q90 300 180 312V390H0z" fill="#86bd5b" /><path d="M66 390Q86 344 76 307H86Q108 344 120 390z" fill="#e8d9b2" />
    <path d={sweep([[168, 396], [160, 330], [154, 270], [158, 200], [166, 130], [160, 60]], 19, 4, 'end') + sweep([[158, 262], [130, 236], [84, 226], [36, 228], [-8, 222]], 10, 5, 'none') + sweep([[160, 196], [140, 160], [108, 138], [92, 100]], 7, 2, 'end') + sweep([[118, 144], [92, 138], [66, 118]], 4.5, 1.6, 'end') + sweep([[164, 140], [176, 112], [184, 80]], 5, 2, 'end') + sweep([[134, 154], [138, 126], [130, 92]], 4.5, 1.6, 'end') + sweep([[60, 226], [48, 212], [30, 204]], 3.6, 1.6, 'end')} fill="#4f3f3a" />
    {pigeon(94, 189, 2.1, false, grey, 1.2)}{pigeon(22, 205, 1.1, true, white, 0.6)}{pigeon(42, 350, 1.7, false, grey, -1)}{pigeon(134, 362, 1.8, true, brown, 0.8)}{feather(112, 50, 1.3, 32, '#ee5a3c')}{feather(26, 122, 1.05, -26, '#f2b632')}{feather(120, 290, 1, -38, '#ee5a3c')}</>;
}

function Silicio() {
  // Mixed media. A one-bit heart on a lit screen, roses drawn in a single red line above, roses in full colour below.
  const red = ['#7d1424', '#b3202f', '#d63a45', '#ee6a68'], white = ['#a08f9f', '#d6cbd3', '#efe6ec', '#ffffff'];
  const rose = (x: number, y: number, s: number, tilt: number, c: string[]) => place(x, y, s, tilt, <g stroke={c[0]} stroke-width="1.1">{n(7).map(i => <path key={`a${i}`} d={ring(...on(0, 0, 11, i * 2 * Math.PI / 7), 8)} fill={c[1]} />)}{n(6).map(i => <path key={`b${i}`} d={ring(...on(0, 0, 7.5, i * Math.PI / 3 + 0.4), 6.6)} fill={c[2]} />)}{n(5).map(i => <path key={`c${i}`} d={ring(...on(0, 0, 3.8, i * 2 * Math.PI / 5 + 0.2), 4.8)} fill={c[3]} />)}<path d="M-2.5 1Q-2.5-3.5 1.5-3 4.5-1 2.5 2-1 4-1.5.5" fill="none" stroke-width="1.6" stroke-linecap="round" /></g>);
  const single = (x: number, y: number, s: number, tilt: number) => place(x, y, s, tilt, <Line d="M0 0Q4-5 7 0 7 8-1 8-10 7-9-3-6-13 4-12 15-9 14 3 11 16-3 16-17 14-17-2-15-18 0-20 M-1 16Q3 36-2 58M1 36Q10 24 22 28 16 40 1 36" c="#ee4a58" w={1.9 / s} />);
  const bits = ['..XXX...XXX..', '.XXXXX.XXXXX.', 'XXXXXXXXXXXXX', 'XXXXXXXXXXXXX', 'XXXXXXXXXXXXX', '.XXXXXXXXXXX.', '..XXXXXXXXX..', '...XXXXXXX...', '....XXXXX....', '.....XXX.....', '......X......'], px = 4.4, heart = (lit: boolean) => bits.map((row, j) => [...row].map((c, i) => c === 'X' && (j < 5 && j > 0 && i > 1 && i < 4 && i + j < 6) === lit ? `M${f(61.4 + i * px)} ${f(146 + j * px)}h${px}v${px}h-${px}z` : '').join('')).join('');
  const leaf = (x: number, y: number, s: number, a: number) => place(x, y, s, a, <><path d="M0 0Q9-12 26-6 17 9 0 0z" fill="#3b8a66" /><path d="M0 0Q12-3 26-6 17 9 0 0z" fill="#2c6b4f" /></>);
  return <>{page('#14121f')}<path d={ring(90, 176, 120)} fill="#1b182b" /><path d={ring(90, 176, 92)} fill="#252039" />
    {single(40, 40, 1.25, -8)}{single(136, 34, 1.15, 10)}
    <path d={box(22, 122, 136, 102, 6)} fill="#4a4662" /><path d={box(26, 126, 128, 94, 3)} fill="#0c0b14" /><path d="M32 132H148V214H32z" fill="#ffffff" /><path d={heart(false)} fill="#14121f" /><path d={heart(true)} fill="#ee4a58" /><path d="M8 232L22 224H158L172 232z" fill="#6d688c" /><path d="M8 232H172V238Q172 242 168 242H12Q8 242 8 238z" fill="#9a95ba" /><path d={box(74, 232, 32, 4, 2)} fill="#6d688c" />
    <Line d="M46 242Q40 270 46 300M90 242V300M134 242Q140 270 134 300" c="#2c6b4f" w={4} />{leaf(46, 276, 0.9, 200)}{leaf(90, 268, 0.9, -24)}{leaf(134, 276, 0.9, -20)}
    {rose(16, 330, 1.25, 0, white)}{rose(164, 330, 1.25, 30, white)}{rose(90, 302, 1.3, 20, white)}{rose(50, 322, 1.55, 10, red)}{rose(130, 322, 1.55, 40, red)}{rose(90, 352, 1.7, 0, red)}{rose(26, 374, 1.6, 50, red)}{rose(154, 374, 1.6, 15, red)}{rose(60, 388, 1.3, 30, white)}{rose(120, 388, 1.3, 60, white)}</>;
}

function Panetteria() {
  // A cartoon of the 2000s: flat pink, white line doodles, a thin dark line and one hard shade. Morning at the baker's.
  const crust = '#e09a52', light = '#f5c585', deep = '#c07a3c', cream = '#fff3e2', k = '#5a2030';
  const LOAF = 'M-10-56Q0-74 10-56L11 56Q0 72-11 56z', HORN = 'M-24 10Q-22-12 0-15 22-12 24 10 18 14 14 8 8-1 0-1T-14 8Q-18 14-24 10z', BUN = 'M-20 6Q-20-14 0-15 20-14 20 6 18 13 0 13T-20 6z';
  const baguette = (x: number, y: number, s: number, tilt: number) => place(x, y, s, tilt, <Toon d={LOAF} c={crust} k={k} w={1.8}><path d="M4-64Q8-60 10-56L11 56Q8 64 3 66z" fill={deep} /><path d={n(5).map(i => `M-7 ${-32 + i * 19}Q0 ${-43 + i * 19} 7 ${-42 + i * 19}Q3 ${-33 + i * 19}-7 ${-32 + i * 19}z`).join('')} fill={cream} /></Toon>);
  const croissant = (x: number, y: number, s: number, tilt: number) => place(x, y, s, tilt, <Toon d={HORN} c={crust} k={k} w={2}><path d="M-24 10Q-22-4-15-9.500L-8 1Q-13 4-15 9-19 13-24 10zM-5-14.500Q0-16 5-14.500L4-1H-4zM24 10Q22-4 15-9.500L8 1Q13 4 15 9 19 13 24 10z" fill={light} /><Line d="M-14.5-9.500L-8 1M-5-14.500L-4-1M5-14.500L4-1M14.5-9.500L8 1" c={k} w={1.6} /></Toon>);
  const bun = (x: number, y: number, s: number, tilt: number) => place(x, y, s, tilt, <Toon d={BUN} c={crust} k={k} w={2}><path d="M20 6Q18 13 0 13T-20 6Q-10 9 4 6 16 2 18-4 20 0 20 6z" fill={deep} /><Line d="M-10-6L-6 0M-1-8L3-2M8-7L12-1" c={cream} w={3.4} /></Toon>);
  const doodles = ['M-22 4Q-25-2-18-3L16-7Q23-7 22-1 21 3 14 4L-16 8Q-21 8-22 4zM-10-2l4 7M0-3l4 7M10-4l4 7', 'M-15 7Q-14-8 0-9 14-8 15 7 11 9 9 5 5 0 0 0T-9 5Q-11 9-15 7z', 'M-12 8V-2Q-16-10-6-10H6Q16-10 12-2V8z'];
  return <>{page('#fbcfc4')}{n(8).map(q => n(4).map(i => place(i * 56 + (q % 2) * 28 + 4, q * 46 + 62, 0.85, -14, <Line d={doodles[(i + q) % 3]!} c="#fde4dc" w={2.4} />)))}
    {n(10).map(i => <path key={i} d={`M${i * 18} 0h18v36a9 9 0 0 1-18 0z`} fill={i % 2 ? '#fff6f1' : '#dd6485'} />)}<path d="M0 0H180V10H0z" fill="#a63a5a" /><Line d={`M0 10H180${n(10).map(i => `M${i * 18} 10V36a9 9 0 0 0 18 0V10`).join('')}`} c={k} w={1.8} />
    {croissant(40, 86, 1.05, -14)}{bun(142, 84, 0.95, 10)}{baguette(50, 172, 1.15, -19)}{baguette(130, 172, 1.15, 19)}{baguette(76, 158, 1.2, -6)}{baguette(104, 158, 1.2, 6)}{bun(46, 220, 1.35, -6)}{bun(134, 220, 1.35, 6)}{croissant(90, 216, 1.5, 0)}
    <Toon d="M20 232H160L148 322H32z" c="#d99a58" k={k} w={2.4}><Clip id="b" d="M20 232H160L148 322H32z">{n(5).map(j => n(6).map(i => (i + j) % 2 ? <path key={`${i}-${j}`} d={`M${15 + i * 25} ${236 + j * 18}h25v18h-25z`} fill="#e9b377" /> : null))}<Line d={n(4).map(j => `M10 ${254 + j * 18}H170`).join('') + n(7).map(i => `M${15 + i * 25} 232V326`).join('')} c="#a8683a" w={1.4} /></Clip></Toon><Toon d={box(10, 224, 160, 14, 7)} c="#e9b377" k={k} w={2.4} />
    <path d="M0 318H180V390H0z" fill="#fff6f1" /><path d={n(5).map(i => `M${i * 36 + 9} 318h18v72h-18z`).join('')} fill="#dd6485" opacity=".45" /><path d="M0 336h180v18H0zM0 372h180v18H0z" fill="#dd6485" opacity=".45" /><Line d="M0 318H180" c={k} w={2.4} />{bun(44, 356, 1.3, -4)}{croissant(130, 358, 1.4, 6)}</>;
}

function Fama() {
  // Ink on one flat red: black, white, a single grey. Fifteen minutes of fame, everybody shouting and taking pictures.
  const k = '#121012', w = '#fbf8f5', g = '#c4bfbf', x = 100, y = 180;
  const camera = (u: number, v: number, s: number, tilt: number) => { const b = 'M-24-12H-13L-9-19H9L13-12H24Q26-12 26-10V15Q26 17 24 17H-24Q-26 17-26 15V-10Q-26-12-24-12z'; return place(u, v, s, tilt, <><path d={b} fill={w} stroke={w} stroke-width="8" stroke-linejoin="round" /><path d={b} fill={k} /><path d="M-26-3H26V7H-26z" fill={g} /><Toon d={ring(0, 2, 12)} c={w} k={k} w={3.4} /><circle r="6.5" cy="2" fill={k} /><circle cx="-2" cy="0" r="1.8" fill={w} /></>); };
  const star = (u: number, v: number, s: number, c: string) => place(u, v, s, 0, <path d={poly(n(10).map(i => on(0, 0, i % 2 ? 4.6 : 11, i * Math.PI / 5 - Math.PI / 2)))} fill={c} stroke={c} stroke-width="2" stroke-linejoin="round" />), CROWN = 'M-20 12L-25-12-11-1 0-19 11-1 25-12 20 12z', whole = 'M-34-12H-14L36-39Q50 0 36 39L4 13 8 38H-6L-12 12H-34Q-42 0-34-12z';
  return <>{page('#ee2f2a')}<path d={n(12).map(i => { const a = i * Math.PI / 6 + 0.13; return poly([[x, y], on(x, y, 400, a), on(x, y, 400, a + Math.PI / 12)]); }).join('')} fill="#d92420" />
    <g transform="translate(78 208) rotate(-28) scale(1.6)"><path d={whole} fill={w} stroke={w} stroke-width="8" stroke-linejoin="round" /><Toon d="M-12 11L-6 38H8L4 10z" c={g} k={k} w={3} /><path d="M-34-12H-14V12H-34Q-42 0-34-12z" fill={k} stroke={k} stroke-width="3" stroke-linejoin="round" /><Toon d="M-14-13L36-39V39L-14 13z" c={w} k={k} w={3.4}><path d="M-14 4L36 12V39L-14 13z" fill={g} /></Toon><path d="M36-41Q51 0 36 41 25 0 36-41z" fill={k} /><path d="M37-31Q45 0 37 31 31 0 37-31z" fill="#ee2f2a" /></g>
    <path d={sweep([[142, 86], [152, 96], [158, 108]], 6, 6, 'none') + sweep([[156, 70], [170, 84], [178, 102]], 6, 6, 'none')} fill={w} />
    {place(52, 88, 1.35, -12, <><path d={CROWN} fill={w} stroke={w} stroke-width="8" stroke-linejoin="round" /><Toon d={CROWN} c={w} k={k} w={3.4} /><path d="M-21 6H21L20 12H-20z" fill={k} /></>)}{camera(48, 318, 1.35, -8)}{camera(136, 304, 1.15, 8)}{star(26, 150, 1, w)}{star(166, 262, 0.9, k)}{star(108, 60, 0.9, k)}{star(18, 268, 0.9, k)}{star(92, 276, 0.8, w)}
    <path d="M0 0H180V22L0 34z" fill={k} /><path d="M0 34L180 22V30L0 42z" fill={w} /><path d="M0 390V364L180 352V390z" fill={k} /><path d="M0 364L180 352V344L0 356z" fill={w} /></>;
}

function Bosco() {
  // Shadow theatre. A flat paper moon, firs one behind the other, a still lake, and somebody's windows still lit.
  const mx = 92, my = 132, R = 58, fir = (x: number, y: number, h: number, w: number) => n(4).map(i => { const t = (i + 1) / 4, a = y - h + h * i * 0.2, b = y - h + h * t, q = w * (0.4 + 0.6 * t); return `M${x} ${f(a)}L${f(x + q)} ${f(b)}Q${x} ${f(b - h * 0.05)} ${f(x - q)} ${f(b)}z`; }).join('') + `M${x - 2} ${y - 2}h4v8h-4z`;
  const bat = 'M0 0L-3-5-5-1Q-12-9-22-6-16-3-15 3-10 0-7 5-3 2 0 8 3 2 7 5 10 0 15 3 16-3 22-6 12-9 5-1L3-5z', house = (x: number, y: number, w: number, roof: string) => <g key={x}><path d={`M${x} ${y}h${w}V390h${-w}z`} fill="#2a1a16" /><path d={`M${f(x + w * 0.66)} ${f(y - w * 0.62)}h6v${f(w * 0.4)}h-6z`} fill="#2a1a16" /><path d={`M${x - 5} ${y + 2}L${f(x + w / 2)} ${f(y - w * 0.6)} ${x + w + 5} ${y + 2}z`} fill={roof} stroke={roof} stroke-width="3" stroke-linejoin="round" /><path d={box(x + w / 2 - 11, y + 12, 9, 12, 1.5) + box(x + w / 2 + 2, y + 12, 9, 12, 1.5)} fill="#ffb052" /></g>;
  return <>{page('#10222a')}<path d="M0 96H180V390H0z" fill="#152c35" /><path d="M0 190H180V390H0z" fill="#1c3a45" /><path d={stars([[24, 48, 5], [70, 30, 4], [150, 34, 6], [166, 104, 4], [16, 112, 4], [116, 52, 3.5]])} fill="#f4dcae" />
    <path d={ring(mx, my, R + 12)} fill="#33474a" /><path d={ring(mx, my, R)} fill="#fbdfa6" /><path d={ring(74, 116, 9) + ring(112, 142, 13) + ring(88, 164, 6)} fill="#f3cd8c" />{place(64, 142, 0.8, -8, <path d={bat} fill="#10222a" />)}{place(118, 108, 1.1, 8, <path d={bat} fill="#10222a" />)}{place(150, 158, 0.6, -4, <path d={bat} fill="#10222a" />)}
    <path d={[[8, 74], [32, 92], [56, 70], [80, 60], [104, 64], [128, 78], [152, 94], [176, 76]].map(([x, h]) => fir(x!, 262, h!, 17)).join('')} fill="#2f5f6b" /><path d="M0 250H180V300H0z" fill="#2f5f6b" /><path d={[[-2, 104], [24, 82], [48, 62], [134, 60], [158, 86], [182, 108]].map(([x, h]) => fir(x!, 284, h!, 20)).join('')} fill="#1f4450" /><path d="M0 274H180V310H0z" fill="#1f4450" />
    <path d="M0 296Q90 276 180 296V340H0z" fill="#4aa096" /><path d={box(62, 298, 60, 4) + box(74, 307, 40, 4) + box(82, 316, 22, 4)} fill="#fbdfa6" /><path d="M0 330Q90 316 180 330V390H0z" fill="#0c181d" /><path d={fir(8, 368, 168, 30) + fir(172, 368, 186, 30)} fill="#0c181d" />{house(38, 352, 42, '#a8481d')}{house(98, 346, 48, '#c65a22')}<path d={[[60, 300, 1.8], [128, 280, 2], [112, 314, 1.5], [146, 318, 2], [40, 322, 1.6]].map(([x, y, q]) => ring(x!, y!, q!)).join('')} fill="#ff9a3c" /></>;
}

export const choirScenes = {straordinari: Straordinari, pista: Pista, celeste: Celeste, spartito: Spartito, palco: Palco, interferenza: Interferenza,
  diretta: Diretta, piccioni: Piccioni, silicio: Silicio, panetteria: Panetteria, fama: Fama, bosco: Bosco} satisfies Record<string, () => VNode>;
/** Repeated ornament under the status bar: [unit width, ground, drawing], 16 units tall. */
export const choirFriezes: Record<keyof typeof choirScenes, [number, string, ComponentChildren]> = {
  straordinari: [56, '#eec570', <><path d="M28 0h28v16H28z" fill="#1b2c4e" /><path d="M4 3h18v11H4z" fill="#b8325c" stroke="#fffaf0" stroke-width="2" /><path d="M4 3l9 7 9-7" fill="none" stroke="#fffaf0" stroke-width="1.6" /><path d="M43 1l-6 3-2 5 3 5 6 1-3-4-1-5z" fill="#f6e6bd" /><path d="M50 4l1.2 2.5-1.2 2.5-1.2-2.5z" fill="#f3d083" /></>],
  pista: [48, '#1c161c', <><path d="M0 0h12L6 16z" fill="#f2e02c" /><path d="M12 0h12l-6 16z" fill="#f28a22" /><path d="M24 0h12l-6 16z" fill="#e82bc4" /><path d="M36 0h12l-6 16z" fill="#62d13a" /></>],
  celeste: [44, '#0f0d14', <><path d="M0 16V11l6-2 7 2 8-3 7 2 8-2 8 3v5z" fill="#f0e09a" /><path d="M8 2l1 2-1 2-1-2zM30 1l1.5 3-1.5 3-1.5-3z" fill="#fbf3cf" /><path d="M18 2l4 1-1 3-4-1zM39 3l3-1 1 3-3 1z" fill="#cf9a4c" /></>],
  spartito: [48, '#0e2f36', <><path d="M0 5.500h48M0 10.500h48" stroke="#2f6a72" stroke-width=".8" /><path d="M1 11h13v4H1zM30 6h10v4H30z" fill="#35b5ac" /><path d="M16 1h12v4H16z" fill="#f2894e" /><path d="M42 11h5v4h-5z" fill="#b9f0e6" /></>],
  palco: [40, '#12123a', <g stroke-width="2.6" stroke-linecap="round"><path d="M4 14l2-10M28 14l-1-9" stroke="#4fd6d0" /><path d="M12 14l-2-8" stroke="#f5d04a" /><path d="M20 14l2-11" stroke="#f06a9b" /><path d="M36 14l1-8" stroke="#f58a3c" /></g>],
  interferenza: [42, '#1a1420', <><path d="M0 2h12v4H0zM24 10h16v4H24z" fill="#e23d63" /><path d="M10 6h14v4H10z" fill="#f4eef2" /><path d="M26 2h12v4H26zM2 10h10v4H2z" fill="#3fc3cf" /></>],
  diretta: [44, '#ee5064', <><circle cx="0" cy="0" r="4" fill="#4a55e0" /><circle cx="22" cy="0" r="4" fill="#4a55e0" /><circle cx="44" cy="0" r="4" fill="#4a55e0" /><circle cx="11" cy="15" r="4" fill="#4a55e0" /><circle cx="33" cy="15" r="4" fill="#4a55e0" /><path d={HEART} transform="translate(11 6) scale(.5)" fill="#ffe14a" /><path d={HEART} transform="translate(33 6) scale(.5)" fill="#fff6fb" /></>],
  piccioni: [48, '#a5cdef', <><path d="M0 13Q12 10 24 13t24 0" fill="none" stroke="#4a3a34" stroke-width="2.4" /><path d="M5 11l5-6 4-3 3 2-1 5-4 2zM34 11l-4-5-3-2-3 2 1 4 3 1z" fill="#46586a" /><path d="M40 1q5 3 3 8-5-2-3-8z" fill="#d8402f" /></>],
  silicio: [48, '#1f1a40', <><path d="M0 8h12l3-5 4 10 4-8 2 3h23" fill="none" stroke="#ff7a80" stroke-width="2" stroke-linejoin="round" /><circle cx="39" cy="8" r="4.6" fill="#b01f34" /><path d="M37 8q1-3 4-1 0 4-3 3" fill="none" stroke="#ffb3b6" stroke-width="1.2" /></>],
  panetteria: [24, '#fff6f1', <><path d="M0 0h12v9a6 6 0 0 1-12 0z" fill="#c9506e" /><path d="M12 0h12v9a6 6 0 0 1-12 0z" fill="#f8c4ba" /></>],
  fama: [40, '#ee2f2a', <><path d="M0 16L8 0h8L8 16z" fill="#121012" /><path d="M20 16L28 0h8l-8 16z" fill="#fbf8f5" /></>],
  bosco: [44, '#21424c', <><path d="M0 16l5-12 5 12zM8 16l6-15 6 15zM18 16l4-9 4 9zM24 16l6-14 6 14zM34 16l5-10 5 10z" fill="#070c10" /><circle cx="22" cy="4" r="2.6" fill="#fbdfa6" /></>],
};
