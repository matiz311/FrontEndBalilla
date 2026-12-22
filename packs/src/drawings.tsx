import type {ComponentChildren, VNode} from 'preact';

// Drawings of the art themes (ADR 0021), turned into text by packs/build.mjs. Abstract compositions: no figure and no face, only
// the colours, the marks and the density of detail of each movement. Flat colours. Original drawings, never after an existing work.
const W = 360, H = 130;
const n = (count: number) => Array.from({length: count}, (_, i) => i);
const f = (x: number) => String(Math.round(x * 10) / 10);
type P = readonly [number, number];
/** Repeatable chance: the same drawing at every build. */
const chance = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const poly = (pts: readonly P[]) => `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}z`;
const on = (x: number, y: number, r: number, a: number): P => [x + r * Math.cos(a), y + r * Math.sin(a)];
const ring = (x: number, y: number, r: number) => `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0`;
/** A slice of ring between two radii and two angles. */
const slice = (x: number, y: number, r1: number, r2: number, a: number, b: number) => { const big = b - a > Math.PI ? 1 : 0, [p, q, r, s] = [on(x, y, r2, a), on(x, y, r2, b), on(x, y, r1, b), on(x, y, r1, a)];
  return `M${p.map(f).join(' ')}A${f(r2)} ${f(r2)} 0 ${big} 1 ${q.map(f).join(' ')}L${r.map(f).join(' ')}A${f(r1)} ${f(r1)} 0 ${big} 0 ${s.map(f).join(' ')}z`; };
/** A smooth line through points. */
const curve = (pts: readonly P[]) => pts.slice(0, -1).reduce((d, p1, i) => { const p0 = pts[i - 1] ?? p1, p2 = pts[i + 1]!, p3 = pts[i + 2] ?? p2;
  return `${d}C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`; }, `M${f(pts[0]![0])} ${f(pts[0]![1])}`);
const Bg = ({c}: {c: string}) => <rect width={W} height={H} fill={c} />;
const Clip = ({id, d, children}: {id: string; d: string; children: ComponentChildren}) => <><clipPath id={id}><path d={d} /></clipPath><g clip-path={`url(#${id})`}>{children}</g></>;
/** One path per colour: thousands of marks stay light. */
class Marks { by = new Map<string, string[]>(); add(c: string, d: string) { const l = this.by.get(c); if (l) l.push(d); else this.by.set(c, [d]); }
  fill = () => [...this.by].map(([c, d]) => <path key={c} d={d.join('')} fill={c} />);
  line = (w: number, cap: 'round' | 'butt' = 'round') => [...this.by].map(([c, d]) => <path key={c} d={d.join('')} fill="none" stroke={c} stroke-width={w} stroke-linecap={cap} />); }

function Classico() {
  // Vase painting without the scene: rays, tongues, waves and meander, cut large, with incised lines and crackle.
  const k = '#17100c', t = '#c8693c', hi = '#e39a68', r = chance(4), crack = n(46).map(() => { const x = r() * W, y = r() * H; return `M${f(x)} ${f(y)}l${f(r() * 14 - 7)} ${f(r() * 9)}l${f(r() * 12 - 6)} ${f(r() * 9)}`; }).join('');
  const x = 84, y = 74, key = (s: number) => `M0 ${8 * s}V0H${8 * s}V${7 * s}H${2 * s}V${2 * s}H${6 * s}V${5 * s}H${4 * s}V${4 * s}`;
  return <><Bg c={t} />
    <path d={ring(x, y, 104)} fill={k} /><path d={n(40).map(i => { const a = i * Math.PI / 20; return poly([on(x, y, 101, a - 0.06), on(x, y, 80, a), on(x, y, 101, a + 0.06)]); }).join('')} fill={t} />
    <path d={ring(x, y, 77)} fill={t} /><path d={ring(x, y, 74)} fill={k} /><path d={n(28).map(i => { const a = i * Math.PI / 14; return slice(x, y, 55, 70, a - 0.085, a + 0.085); }).join('')} fill={hi} /><path d={n(28).map(i => { const a = i * Math.PI / 14; return slice(x, y, 58, 67, a - 0.04, a + 0.04); }).join('')} fill="#8d2f1d" />
    <path d={ring(x, y, 52)} fill={t} /><path d={n(12).map(i => { const a = i * Math.PI / 6, [p, q] = on(x, y, 41, a), [u, v] = on(x, y, 30, a + 0.42); return `M${f(p)} ${f(q)}Q${on(x, y, 52, a + 0.3).map(f).join(' ')} ${f(u)} ${f(v)}`; }).join('')} fill="none" stroke={k} stroke-width="7" stroke-linecap="round" />
    <path d={ring(x, y, 26)} fill={k} /><path d={n(8).map(i => { const a = i * Math.PI / 4; return `M${x} ${y}Q${on(x, y, 16, a - 0.4).map(f).join(' ')} ${on(x, y, 24, a).map(f).join(' ')}Q${on(x, y, 16, a + 0.4).map(f).join(' ')} ${x} ${y}`; }).join('')} fill={t} /><circle cx={x} cy={y} r="5" fill={hi} />
    <path d="M196 0h164v130H204Q176 66 196 0z" fill={k} /><path d="M203 0Q184 66 211 130" fill="none" stroke={hi} stroke-width="1.6" /><path d="M208 0Q190 66 216 130" fill="none" stroke={t} stroke-width="3" />
    <g transform="translate(228 34)" fill="none" stroke={t} stroke-width="7">{n(3).map(i => <path key={i} transform={`translate(${i * 58} 0)`} d={`${key(6)}M48 0v48h10`} />)}</g>
    <path d={n(14).map(i => `M${210 + i * 12} 23c0-10 11-12 11-4 0 4-6 4-6 1`).join('')} fill="none" stroke={hi} stroke-width="2.4" stroke-linecap="round" /><path d="M206 27h154M200 8h160" stroke={t} stroke-width="2" /><path d={n(22).map(i => `M${204 + i * 8} 3v3`).join('')} stroke={hi} stroke-width="3" />
    <path d="M208 92h152" stroke={hi} stroke-width="2" /><path d={n(13).map(i => poly([[214 + i * 12, 122], [220 + i * 12, 98], [226 + i * 12, 122]])).join('')} fill={t} /><path d={n(13).map(i => `M${220 + i * 12} 104v15`).join('')} stroke={k} stroke-width="1.4" /><path d="M214 126h146" stroke="#8d2f1d" stroke-width="4" />
    <path d={crack} fill="none" stroke="#5c2413" stroke-width=".6" opacity=".55" /></>;
}

function Bizantino() {
  // Tesserae laid along the curves, as mosaic makers do: gold ground, and discs of glass that cross it.
  const m = new Marks(), r = chance(11), gold = ['#d9ab3c', '#c4932a', '#e8c464', '#b9851f', '#f0d486'];
  const discs = [{x: 78, y: 70, R: 58, rows: ['#f8f1dc', '#1c6e86', '#124a63', '#1c6e86', '#a8322d', '#d9ab3c', '#a8322d', '#f8f1dc']}, {x: 214, y: 26, R: 46, rows: ['#a8322d', '#7a1f22', '#f8f1dc', '#2c8a78', '#124a63', '#e8c464']}, {x: 306, y: 104, R: 52, rows: ['#124a63', '#2f8fa8', '#f8f1dc', '#a8322d', '#e8c464', '#1c6e86', '#124a63']}];
  const c0 = discs[0]!, step = 6.6;
  const piece = (x: number, y: number, rad: number, a: number, da: number, c: string) => { const j = () => (r() - 0.5) * 0.9; m.add(c, poly([[rad + 0.4, a], [rad + step - 0.9, a], [rad + step - 0.9, a + da], [rad + 0.4, a + da]].map(([q, b]) => { const [u, v] = on(x, y, q!, b!); return [u + j(), v + j()] as P; }))); };
  for (let k = 0; k < 52; k++) { const rad = 8 + k * step, count = Math.round(2 * Math.PI * rad / step); for (let i = 0; i < count; i++) { const a = i * 2 * Math.PI / count, [u, v] = on(c0.x, c0.y, rad + 3, a);
    if (u < -4 || u > W + 4 || v < -4 || v > H + 4 || discs.some(d => Math.hypot(u - d.x, v - d.y) < d.R + 2)) continue; piece(c0.x, c0.y, rad, a, 2 * Math.PI / count * 0.86, k % 9 === 7 ? '#8a5c1a' : gold[Math.floor(r() * 5)]!); } }
  for (const d of discs) for (let k = 0; k * step < d.R; k++) { const rad = d.R - (k + 1) * step, c = d.rows[k % d.rows.length]!, count = Math.max(4, Math.round(2 * Math.PI * (rad + 3) / step)); if (rad < 0) break; for (let i = 0; i < count; i++) piece(d.x, d.y, rad, i * 2 * Math.PI / count, 2 * Math.PI / count * 0.86, r() < 0.14 ? '#d9ab3c' : k % 3 === 2 && i % 2 ? '#e8c464' : c); }
  return <><Bg c="#4a3210" />{m.fill()}</>;
}

function Gotico() {
  // A rose window seen too close: lead, tracery and splinters of glass.
  const lead = '#0e1018', stone = '#9096ae', glass = ['#2f5fc4', '#b8322f', '#d99a26', '#2c8a6a', '#6a3fa8', '#4f86e0', '#7d1f3a', '#f0c65a'], r = chance(21), x = 180, y = 138, m = new Marks();
  for (const [r1, r2, count] of [[14, 30, 10], [30, 47, 20], [56, 74, 24], [74, 92, 48], [101, 119, 40], [119, 138, 60], [146, 168, 48], [168, 200, 64]] as const) for (let i = 0; i < count; i++) { const a = i * 2 * Math.PI / count, b = a + 2 * Math.PI / count, mid = (a + b) / 2; if (Math.sin(mid) > 0.12) continue;
    const c = glass[(i * 3 + Math.floor(r1 / 9) + Math.floor(r() * 2)) % 8]!, d = glass[(i * 5 + 2 + Math.floor(r1 / 13)) % 8]!; m.add(c, slice(x, y, r1, r2, a, b)); if (r1 > 40) m.add(d, poly([on(x, y, r1, a), on(x, y, r2, mid), on(x, y, r1, b)])); }
  const spokes = (r1: number, r2: number, count: number, off = 0) => n(count).map(i => `M${on(x, y, r1, (i + off) * 2 * Math.PI / count).map(f).join(' ')}L${on(x, y, r2, (i + off) * 2 * Math.PI / count).map(f).join(' ')}`).join('');
  const petals = (r1: number, r2: number, count: number) => n(count).map(i => { const a = i * 2 * Math.PI / count, b = a + 2 * Math.PI / count, mid = (a + b) / 2; return `M${on(x, y, r1, a).map(f).join(' ')}Q${on(x, y, r2 * 0.97, a).map(f).join(' ')} ${on(x, y, r2, mid).map(f).join(' ')}Q${on(x, y, r2 * 0.97, b).map(f).join(' ')} ${on(x, y, r1, b).map(f).join(' ')}`; }).join('');
  return <><Bg c="#3a3e52" /><g stroke={lead} stroke-width="1.6" stroke-linejoin="round">{m.fill()}</g>
    <path d={petals(30, 50, 10) + petals(56, 95, 12) + petals(101, 141, 20) + petals(146, 204, 16)} fill="none" stroke={lead} stroke-width="6" /><path d={petals(30, 50, 10) + petals(56, 95, 12) + petals(101, 141, 20) + petals(146, 204, 16)} fill="none" stroke={stone} stroke-width="3" />
    {[51.5, 96.5, 142].map(q => <g key={q} fill="none"><path d={ring(x, y, q)} stroke={lead} stroke-width="10" /><path d={ring(x, y, q)} stroke={stone} stroke-width="6.5" /><path d={ring(x, y, q)} stroke="#c9cde0" stroke-width="1.2" /></g>)}
    <path d={n(40).map(i => ring(...on(x, y, 96.5, i * Math.PI / 20), 1.7)).join('')} fill={lead} /><path d={spokes(146, 210, 16)} stroke={stone} stroke-width="3" />
    {/* Light through the glass. */}
    <path d="M40 0h26L10 130h-40zM96 0h12L62 130H42zM250 0h34l-46 130h-46z" fill="#fff" opacity=".1" /></>;
}

function Rinascimento() {
  // The drawing under the picture: vanishing lines, solids, compass arcs and sepia hatching.
  const sep = '#6d3f22', red = '#a5542f', sky = '#a9cbdc', vx = 226, vy = 50, u = chance(8), m = new Marks();
  const at = (col: number, z: number): P => [vx + (col * 36) / z, vy + 90 / z], zs = [1, 1.22, 1.5, 1.9, 2.5, 3.5, 5.4, 10];
  for (let k = 0; k < 7; k++) for (let c = -44; c < 44; c++) if ((c + k) % 2 === 0) { const q = [at(c, zs[k]!), at(c + 1, zs[k]!), at(c + 1, zs[k + 1]!), at(c, zs[k + 1]!)]; if (q.every(p => p[0] < -30) || q.every(p => p[0] > W + 30)) continue; m.add(k % 2 ? '#b9683e' : red, poly(q)); }
  const solid = (x: number, y: number, R: number) => { const v = n(6).map(i => on(x, y, R, i * Math.PI / 3 - 0.35)), w = n(3).map(i => on(x, y, R * 0.52, i * 2 * Math.PI / 3 + 0.15)), shade = ['#f3e4c4', '#d9b98a', '#b98a58', '#e6cfa0', '#94623a', '#cda370', '#7d4f2c'];
    const faces: P[][] = [[w[0]!, w[1]!, w[2]!], [w[0]!, v[0]!, v[1]!], [w[0]!, v[1]!, w[1]!], [w[1]!, v[2]!, v[1]!], [w[1]!, v[2]!, v[3]!], [w[1]!, v[3]!, w[2]!], [w[2]!, v[4]!, v[3]!], [w[2]!, v[4]!, v[5]!], [w[2]!, v[5]!, w[0]!], [w[0]!, v[5]!, v[0]!]];
    return <g stroke={sep} stroke-width="1.3" stroke-linejoin="round">{faces.map((p, i) => <path key={i} d={poly(p)} fill={shade[(i * 3) % 7]} />)}</g>; };
  const hatch = (x: number, y: number, w: number, h: number, c: number) => n(c).map(i => `M${f(x + i * w / c + u())} ${f(y + u() * 5)}l${f(-h * 0.45)} ${f(h - u() * 6)}`).join('');
  return <><Bg c="#efe0c0" /><path d="M0 0h360v50H0z" fill={sky} /><path d="M0 50q50-22 96-10t92-6q60 2 90 8t82-6v14z" fill="#8aa37a" /><path d="M0 50q70-10 130-3t230 0v3z" fill="#5f8078" />{m.fill()}
    <path d={n(17).map(i => `M${vx} ${vy}L${f(-160 + i * 48)} ${i % 2 ? 0 : 130}`).join('')} stroke={sep} stroke-width=".6" />
    <path d="M0 0h64v130H0z" fill="#d9b98a" /><path d="M64 0l34 14v84L64 130z" fill="#b98a58" /><path d="M72 130V50q9-24 18-18v72z" fill={sky} /><path d="M10 130V58a22 26 0 0 1 44 0v72z" fill="#94623a" /><path d="M16 130V60a16 20 0 0 1 32 0v70z" fill="#2f6285" /><path d="M0 18h64l34 8M0 24h64l34 7" fill="none" stroke={red} stroke-width="2.6" />
    {solid(150, 66, 38)}{solid(312, 88, 24)}
    <path d={hatch(140, 100, 56, 18, 20) + hatch(306, 110, 40, 12, 14) + hatch(40, 30, 24, 28, 12) + hatch(96, 40, 10, 44, 6)} stroke={sep} stroke-width=".8" fill="none" />
    <g fill="none" stroke={sep} stroke-width=".9"><path d={ring(150, 66, 38) + ring(150, 66, 62) + ring(248, 66, 62)} /><path d="M88 66h222M199 4v124M150 28v76M248 4v124" stroke-dasharray="4 3" /><path d="M248 4a62 62 0 0 1 62 62M199 27l49-23M199 105l49 23" /></g>
    <path d={ring(268, 22, 11)} fill={red} /><path d={ring(268, 22, 11) + ring(268, 22, 15)} fill="none" stroke={sep} /></>;
}

function Barocco() {
  // Light against dark: folds of heavy cloth torn open by gold scrolls, engraved line by line.
  const g = '#d6a545', hi = '#f7dc9a', lo = '#7c5314', reds = ['#2a0f13', '#4b121b', '#751b26', '#9c2a33', '#c14a4a', '#58151f', '#34101a'];
  const spiral = (x: number, y: number, R: number, dir: number, a0: number, turns = 1.7) => curve(n(26).map(i => { const t = i / 25; return on(x, y, R * (1 - t) ** 1.15 + 2.5, a0 + dir * t * turns * 2 * Math.PI); }));
  const leaf = (x: number, y: number, a: number, L: number) => `M0 0C${f(L * 0.2)} ${f(-L * 0.42)} ${f(L * 0.7)} ${f(-L * 0.4)} ${f(L)} 0C${f(L * 0.72)} ${f(-L * 0.08)} ${f(L * 0.4)} ${f(L * 0.16)} 0 0z|translate(${f(x)} ${f(y)}) rotate(${a})`;
  const scrolls = [spiral(66, 52, 46, 1, 2.4), spiral(150, 92, 42, -1, -2.6), spiral(232, 44, 48, 1, 2.2), spiral(318, 88, 44, -1, -2.4), spiral(18, 112, 24, -1, -1), spiral(196, 8, 22, -1, 1), spiral(284, 6, 20, 1, 2), spiral(108, 14, 18, 1, 0.4)];
  const leaves = [[104, 44, 40, 34], [96, 66, 100, 28], [112, 108, 190, 30], [178, 58, -50, 34], [190, 84, 10, 36], [204, 100, 60, 26], [262, 82, 80, 30], [278, 58, -20, 40], [300, 40, -70, 28], [30, 74, 150, 30], [40, 14, 200, 34], [346, 48, -60, 30], [140, 46, -120, 30], [246, 98, 130, 26]].map(([x, y, a, L]) => leaf(x!, y!, a!, L!).split('|'));
  return <><Bg c="#1a0b0d" />
    {n(15).map(i => { const x = -60 + i * 31; return <path key={i} d={`M${x} 0C${x + 60} 34 ${x - 28} 78 ${x + 44} 130h${26 + (i * 7) % 14}C${x + 6} 84 ${x + 92} 40 ${x + 26} 0z`} fill={reds[(i * 3) % 7]} />; })}
    {n(15).map(i => { const x = -44 + i * 31; return <path key={i} d={n(4).map(k => `M${x + k * 3} 0C${x + 60 + k * 3} 34 ${x - 28 + k * 3} 78 ${x + 44 + k * 3} 130`).join('')} fill="none" stroke={i % 2 ? '#1a0b0d' : '#e07a6c'} stroke-width=".6" opacity=".5" />; })}
    <path d="M0 130L130 0h52L30 130z" fill="#f7dc9a" opacity=".1" />
    <g fill="none" stroke-linecap="round">{([[lo, 11, 1.5], [g, 8, 0], [hi, 1.8, -1.6]] as const).map(([c, w, o]) => <path key={c} d={scrolls.join('')} stroke={c} stroke-width={w} transform={`translate(${o} ${o})`} />)}</g>
    {leaves.map(([d, t], i) => <g key={i} transform={t}><path d={d} fill={i % 3 ? g : '#b98527'} stroke={lo} stroke-width="1.2" /><path d="M3-1Q12-9 24-5M8-2Q14-5 20-2" fill="none" stroke={hi} stroke-width="1.1" /></g>)}
    <path d={n(34).map(i => ring(6 + i * 10.8, 65 + 40 * Math.sin(i * 0.52 + 0.6), 2.3)).join('')} fill="#fbeede" stroke={lo} stroke-width=".7" /></>;
}

function Neoclassico() {
  // Measure and white relief on pale blue: fluting, a patera, laurel and beads.
  const m = '#ffffff', sh = '#c3ced9', dk = '#8ba3ba', gold = '#b08a3a', x = 128, y = 65;
  const garland = (x0: number, w: number, y0: number, sag: number) => n(13).map(i => { const t = i / 12, px = x0 + w * t, py = y0 + sag * 4 * t * (1 - t), a = Math.atan2(sag * 4 * (1 - 2 * t), w) * 180 / Math.PI; return [35, -35].map(o => <path key={`${i}${o}`} d="M0 0q5-5 12 0-7 5-12 0z" transform={`translate(${f(px)} ${f(py)}) rotate(${f(a + o)})`} />); });
  return <><Bg c="#a9bfd2" />
    <path d="M196 0h164v130H196z" fill="#8fabc3" />
    {n(9).map(i => <g key={i}><path d={`M${200 + i * 18} 26a7 7 0 0 1 14 0v80a7 7 0 0 1-14 0z`} fill={m} /><path d={`M${207 + i * 18} 19a7 7 0 0 1 7 7v80a7 7 0 0 1-7 7z`} fill={sh} /><path d={`M${212 + i * 18} 24v84`} stroke={dk} /></g>)}
    <path d="M196 0h164v13H196zM196 118h164v12H196z" fill={m} /><path d="M196 13h164M196 118h164" stroke={gold} stroke-width="1.6" /><path d={n(28).map(i => ring(199 + i * 6, 6.5, 1.8)).join('')} fill={dk} /><path d={n(14).map(i => `M${199 + i * 12} 130v-8h6v5h-3`).join('')} fill="none" stroke={dk} stroke-width="1.4" />
    <path d={ring(x, y, 60)} fill={m} /><path d={ring(x, y, 60)} fill="none" stroke={gold} stroke-width="1.6" /><path d={n(48).map(i => ring(...on(x, y, 55.5, i * Math.PI / 24), 1.9)).join('')} fill={dk} /><path d={ring(x, y, 51)} fill="#8fabc3" />
    <path d={n(24).map(i => { const a = i * Math.PI / 12, w = 0.115; return `M${on(x, y, 20, a - w * 0.8).map(f).join(' ')}L${on(x, y, 43, a - w).map(f).join(' ')}Q${on(x, y, 52, a).map(f).join(' ')} ${on(x, y, 43, a + w).map(f).join(' ')}L${on(x, y, 20, a + w * 0.8).map(f).join(' ')}z`; }).join('')} fill={m} /><path d={n(24).map(i => { const a = i * Math.PI / 12; return `M${on(x, y, 21, a).map(f).join(' ')}L${on(x, y, 46, a).map(f).join(' ')}L${on(x, y, 43, a + 0.11).map(f).join(' ')}L${on(x, y, 20, a + 0.09).map(f).join(' ')}z`; }).join('')} fill={sh} />
    <path d={ring(x, y, 18)} fill={m} stroke={gold} stroke-width="1.5" /><path d={n(8).map(i => { const a = i * Math.PI / 4; return `M${x} ${y}Q${on(x, y, 10, a - 0.5).map(f).join(' ')} ${on(x, y, 15, a).map(f).join(' ')}Q${on(x, y, 10, a + 0.5).map(f).join(' ')} ${x} ${y}`; }).join('')} fill={dk} /><circle cx={x} cy={y} r="3.4" fill={gold} />
    <path d="M0 0h58v130H0z" fill={m} /><path d="M58 0v130M50 0v130" stroke={sh} stroke-width="2" /><path d="M54 0v130" stroke={gold} stroke-width="1.4" />
    <g fill={dk}>{garland(-14, 62, 22, 14)}{garland(-14, 62, 58, 14)}{garland(-14, 62, 94, 14)}</g><path d={[22, 58, 94].map(q => ring(48, q, 3) + ring(-10, q, 3)).join('')} fill={gold} />
</>;
}

function Impressionismo() {
  // Only light: short loaded touches that turn with the water, four depths of colour and a warm break.
  const r = chance(31), under = new Marks(), over = new Marks(), spark = new Marks();
  const zone = (x: number, y: number) => { const warm = Math.hypot((x - 250) / 1.5, y - 34 - 0.1 * x + 25), shore = y + 10 * Math.sin(x / 46);
    if (warm < 20) return ['#fbe3b4', '#f9c98a', '#f6a65b', '#fff4d8']; if (warm < 42) return ['#f3cfc0', '#e9b3b4', '#f7dcc0', '#c9b2d6'];
    if (shore < 40) return ['#a9c4e4', '#c7d8ee', '#b7b4dd', '#8fb0da']; if (shore < 62) return ['#5f8f74', '#8fb07a', '#46708a', '#a9c08a'];
    return x > 190 && x < 316 && r() < 0.42 ? ['#f6a65b', '#f9cfa0', '#e9a0a0', '#fbe3b4'] : ['#5f86b8', '#4d70a6', '#8a86c4', '#7fb0c8']; };
  const touch = (m: Marks, x: number, y: number, len: number) => { const a = 0.5 * Math.sin(x / 38 + y / 21) + (y < 48 ? -0.35 : 0) + (r() - 0.5) * 0.4, c = zone(x, y), dx = Math.cos(a) * len, dy = Math.sin(a) * len; m.add(c[Math.floor(r() * 4)]!, `M${f(x - dx / 2)} ${f(y - dy / 2)}q${f(dx / 2 - dy * 0.2)} ${f(dy / 2 + dx * 0.2)} ${f(dx)} ${f(dy)}`); };
  for (let i = 0; i < 520; i++) touch(under, r() * W, r() * H, 18); for (let i = 0; i < 640; i++) touch(over, r() * W, r() * H, 8 + r() * 6);
  for (let i = 0; i < 90; i++) { const x = r() * W, y = 62 + r() * 66; spark.add(['#fff4d8', '#c4577e', '#e8edf8', '#34508c'][i % 4]!, `M${f(x)} ${f(y)}h${f(3 + r() * 5)}`); }
  return <><Bg c="#8fb0da" />{under.line(7)}{over.line(3.6)}{spark.line(2.2)}</>;
}

function Liberty() {
  // Whiplash lines in bundles, and the cells of enamel they leave between them.
  const st = '#476031', dk = '#26331f', gold = '#b08a3a';
  const curl = (x: number, y: number, R: number, a0: number, dir: number, turns: number): P[] => n(15).map(i => { const t = i / 14; return on(x, y, R * (1 - t * 0.86), a0 + dir * t * turns * 2 * Math.PI); });
  const bundle = (o: number): P[] => [[-10, 118 - o * 1.3], [36, 106 - o], [78, 66 - o], ...curl(134, 62, 42 + o, -2.6, 1, 1.35)], second = (o: number): P[] => [[370, 8 + o * 1.3], [326, 20 + o], [286, 58 + o], ...curl(232, 66, 42 + o, 0.55, 1, 1.35)];
  const eye = (x: number, y: number, s: number, a: number) => <g key={`${x}${y}`} transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`} stroke={dk} stroke-width="1.4">
    <path d="M0 30C-26 10-20-24 0-34 20-24 26 10 0 30z" fill="#7d9a55" /><path d={n(9).map(i => `M0 28Q${-22 + i * 5.5} 4 ${-15 + i * 3.8} ${f(-21 - 8 * Math.cos((i - 4) / 3))}`).join('')} fill="none" stroke={gold} stroke-width="1" /><path d="M0 16C-16 4-12-16 0-22 12-16 16 4 0 16z" fill="#e7a3b4" /><path d="M0 8C-10 0-8-12 0-15 8-12 10 0 0 8z" fill="#2f6d72" /><circle cy="-3" r="3.6" fill="#f3e6bd" /></g>;
  return <><Bg c="#dfe2c4" /><path d={ring(134, 62, 56)} fill="#c7d2a0" /><path d={ring(232, 66, 56)} fill="#f0dcc0" />
    <path d="M0 0h118Q70 14 52 52T0 92z" fill="#a9c3b0" stroke={dk} stroke-width="1.6" /><path d="M360 130H244q48-14 66-52t50-40z" fill="#cf7189" stroke={dk} stroke-width="1.6" /><path d="M360 130h-76q34-14 46-38t30-26z" fill="#a04561" stroke={dk} stroke-width="1.4" /><path d="M0 0h72Q40 10 30 34T0 58z" fill="#4f7d74" stroke={dk} stroke-width="1.4" />
    <path d={n(8).map(i => curve(bundle(-8 + i * 2.6))).join('') + n(8).map(i => curve(second(-8 + i * 2.6))).join('')} fill="none" stroke={st} stroke-width="1.5" /><path d={curve(bundle(0)) + curve(second(0))} fill="none" stroke={dk} stroke-width="5" stroke-linecap="round" /><path d={curve(bundle(0)) + curve(second(0))} fill="none" stroke={gold} stroke-width="1.6" />
    {eye(26, 100, 0.8, -28)}{eye(92, 98, 0.62, 24)}{eye(284, 26, 0.85, 200)}{eye(334, 40, 0.6, 150)}{eye(300, 92, 0.72, -40)}{eye(183, 22, 0.55, 10)}{eye(184, 108, 0.6, 180)}{eye(140, 66, 0.5, 40)}{eye(230, 64, 0.5, 210)}
    <path d={n(26).map(i => ring(...on(134, 62, 53, 0.5 + i * 0.09), 1.6) + ring(...on(232, 66, 53, 3.6 + i * 0.09), 1.6)).join('')} fill="#a04561" /></>;
}

function Futurismo() {
  // Speed alone: wedges, broken arcs and lines of force that cut one another.
  const c = ['#f0692e', '#f7b03c', '#2f7fc0', '#c22f36', '#fdf4ea', '#134a7a', '#7cc6f0'], r = chance(17), x = 254, y = 74;
  return <><Bg c="#262a3b" />
    {n(34).map(i => { const a = 2.45 + i * 0.047 + r() * 0.03, L = 180 + r() * 160, w = 0.012 + r() * 0.03; return <path key={i} d={poly([on(x, y, 14, a), on(x, y, L, a - w), on(x, y, L, a + w)])} fill={c[(i * 3) % 7]} opacity={f(0.55 + r() * 0.45)} />; })}
    {n(7).map(i => { const q = x - i * 25, R = 62 - i * 4; return <g key={i} opacity={f(1 - i * 0.1)}><path d={slice(q, y, R - 15, R, -1.5 + i * 0.12, 0.4)} fill={c[i % 4]} /><path d={slice(q, y, R - 26, R - 17, -0.2, 1.7 - i * 0.1)} fill={c[(i + 4) % 7]} /><path d={slice(q, y, R - 38, R - 30, -2.6, -0.8)} fill={c[(i + 2) % 7]} /></g>; })}
    {n(12).map(i => <path key={i} d={`M${-40 + i * 38} 130L${20 + i * 38 + (i * 13) % 30} 0h${4 + (i * 5) % 11}L${-20 + i * 38} 130z`} fill={c[(i * 5 + 1) % 7]} opacity=".38" />)}
    <path d={n(16).map(i => { const q = 6 + i * 8; return `M${f(r() * 90)} ${q}L${f(180 + r() * 180)} ${f(q - 10 + r() * 8)}`; }).join('')} stroke="#fdf4ea" stroke-width=".9" /><path d={n(5).map(i => poly([[300 + i * 13, 20 + i * 17], [360, 8 + i * 25], [322 + i * 9, 34 + i * 18]])).join('')} fill="#fdf4ea" /><path d={n(5).map(i => poly([[306 + i * 11, 30 + i * 18], [360, 20 + i * 25], [330 + i * 6, 42 + i * 17]])).join('')} fill="#c22f36" />
    <circle cx={x} cy={y} r="11" fill="#fdf4ea" /><path d={n(6).map(i => slice(x - i * 25, y, 11, 13.5, -1.2, 1.2)).join('')} fill="#fdf4ea" /><circle cx={x} cy={y} r="5" fill="#14161f" /></>;
}

function Astratto() {
  const r = chance(3), k = '#1d1d1b';
  return <><Bg c="#efe3c8" />
    <path d="M0 0h54v130H0zM300 48h60v82h-60z" fill="#56728a" /><path d="M54 0h26v130H54zM300 0h60v48h-60z" fill="#d0711f" /><path d="M210 70h90v60h-90z" fill="#cbb892" /><path d="M210 0h34v70h-34z" fill="#8fa3b0" /><path d="M0 96h54v34H0z" fill="#3d5568" /><path d="M80 96h50v34H80z" fill="#c9a25f" />
    <g fill="none" stroke-width="13"><circle cx="146" cy="60" r="44" stroke="#c4561a" /><circle cx="146" cy="60" r="27" stroke={k} /></g><circle cx="146" cy="60" r="13" fill="#56728a" /><path d={slice(146, 60, 37.5, 50.5, -0.9, 0.7)} fill="#efb45c" /><path d={slice(146, 60, 20.5, 33.5, 2, 3.4)} fill="#c4561a" />
    <path d={slice(300, 70, 0, 56, Math.PI, Math.PI * 1.5)} fill="#c4561a" /><path d={slice(300, 70, 0, 36, Math.PI, Math.PI * 1.5)} fill={k} /><path d={slice(300, 70, 0, 18, Math.PI, Math.PI * 1.5)} fill="#efe3c8" /><path d={slice(300, 48, 0, 34, 0, Math.PI / 2)} fill={k} /><path d={ring(336, 24, 14)} fill="#efe3c8" /><path d={ring(336, 24, 7)} fill={k} />
    <path d={n(9).map(i => `M${216 + i * 9} 76v48`).join('')} stroke={k} stroke-width="1.6" /><path d={n(7).map(i => `M6 ${8 + i * 7}h42`).join('')} stroke="#efe3c8" stroke-width="1.6" /><path d={n(6).map(i => `M306 ${92 + i * 6}h48`).join('')} stroke="#efe3c8" stroke-width="1.6" /><path d={poly([[214, 126], [250, 86], [262, 126]])} fill="#c4561a" />
    <path d="M80 0v130M210 0v130M300 0v130M210 70h150M0 96h210M54 0v130M300 48h60M244 0v14" stroke={k} stroke-width="3.5" />
    <path d={n(150).map(() => `M${f(r() * W)} ${f(r() * H)}h${f(0.6 + r())}`).join('')} stroke={k} stroke-width=".8" opacity=".5" /></>;
}

/** Pencil that looks for the line: the same curve gone over, never quite in the same place. */
const pencil = (r: () => number, pts: readonly P[], passes: number, off: number) => n(passes).map(() => curve(pts.map(([x, y]) => [x + (r() - 0.5) * off, y + (r() - 0.5) * off] as P))).join('');

function Bozzetto() {
  // A concept artist's sheet of the game: dry grey washes, searching pencil, planes of warm and navy paint, the ball with its rust-red trail.
  const ink = '#1d181b', r = chance(77), wash = new Marks(), dry = (x: number, y: number, w: number, h: number, c: string) => { for (let i = 0; i < w / 1.7; i++) { const a = r() * 14, b = r() * 22; wash.add(c, `M${f(x + i * 1.7)} ${f(y + a)}l${f(r() * 3 - 1.5)} ${f(h - a - b)}`); } };
  dry(0, 54, 34, 78, '#c4c1be'); dry(28, 70, 30, 60, '#dedbd8'); dry(132, 6, 40, 60, '#e2e0dd'); dry(318, 4, 44, 62, '#cfccc9'); dry(196, 84, 34, 50, '#d5d2cf'); dry(300, 58, 30, 26, '#e6e4e1');
  const line = (pts: P[], passes = 3, off = 2.6) => pencil(r, pts, passes, off);
  // A lock of paint: a sweep that swells and thins, rust above, almost black below, with strands along it.
  const lock = (pts: P[], w: number, top: string, mid: string, low: string, strands: number) => { const L = pts.length - 1, at = (k: number): P[] => pts.map(([x, y], i) => [x + k * 0.25 * w * Math.sin(i * Math.PI / L), y + k * w * Math.sin(i * Math.PI / L) ** 0.8] as P), band = (p: number, q: number) => `${curve(at(p))}L${curve(at(q).reverse()).slice(1)}z`;
    return <><path d={band(-0.5, 0.62)} fill={low} /><path d={band(-0.5, 0.2)} fill={mid} /><path d={band(-0.4, -0.12)} fill={top} /><path d={n(strands).map(i => curve(at(-0.55 + i * 1.22 / strands).map(([x, y]) => [x + (r() - 0.5) * 5, y + (r() - 0.5) * 2.4] as P))).join('')} fill="none" stroke={ink} stroke-width=".7" /></>; };
  const facet = (pts: P[], c: string) => <path d={poly(pts)} fill={c} />, edge = (...ps: P[][]) => <path d={ps.map(q => line([...q, q[0]!].map(([x, y]) => [x, y] as P).flatMap((q0, i, l) => i ? [[(l[i - 1]![0] + q0[0]) / 2, (l[i - 1]![1] + q0[1]) / 2] as P, q0] : [q0]), 2, 2.4)).join('')} fill="none" stroke={ink} stroke-width="1" />;
  return <><Bg c="#fbfafa" />{wash.line(1.9, 'butt')}
    {/* First thoughts: a ball and a rod, only line. */}
    <path d={line([[14, 26], [30, 10], [50, 18], [50, 38], [30, 46], [14, 34], [18, 18], [36, 10]], 4, 4) + line([[20, 22], [32, 30], [46, 24]], 2, 3) + line([[32, 30], [30, 44]], 2, 3) + line([[2, 76], [40, 66], [82, 58]], 4, 3) + line([[22, 60], [36, 56], [40, 78], [26, 82], [22, 60]], 3, 3) + line([[52, 52], [64, 49], [68, 70], [56, 74], [52, 52]], 3, 3)} fill="none" stroke={ink} stroke-width=".7" />
    {/* The table, seen from a corner: navy pitch between warm planks. */}
    {facet([[96, 134], [150, 52], [330, 30], [372, 80], [372, 134]], '#2a3a54')}{facet([[150, 52], [226, 43], [206, 134], [96, 134]], '#1b2638')}{facet([[262, 38], [330, 30], [372, 80], [372, 96]], '#4f7590')}
    {facet([[74, 134], [138, 40], [150, 52], [98, 134]], '#dd9a7a')}{facet([[52, 134], [124, 40], [138, 40], [74, 134]], '#8a4a38')}{facet([[138, 40], [334, 16], [330, 30], [150, 52]], '#c0694f')}{facet([[138, 40], [232, 28], [236, 41], [150, 52]], '#e8b79c')}{facet([[334, 16], [364, 48], [364, 70], [330, 30]], '#9c7a6c')}
    <path d={line([[108, 134], [158, 60], [328, 38], [366, 82]], 2, 2) + line([[236, 48], [262, 134]], 2, 3) + line([[226, 92], [240, 80], [262, 82], [268, 98], [250, 108], [230, 104], [226, 92]], 2, 3)} fill="none" stroke="#c9cfd8" stroke-width="1.1" />
    <path d={n(16).map(i => `M${f(160 + i * 5)} ${f(58 - i * 0.6 + r() * 3)}l${f(-7 - r() * 4)} ${f(12 + r() * 12)}`).join('') + n(12).map(i => `M${f(70 + i * 4.4)} ${f(118 - i * 6.2)}l${f(7 + r() * 3)} ${f(3 + r() * 3)}`).join('')} stroke={ink} stroke-width=".6" opacity=".7" />
    {edge([[74, 134], [138, 40], [150, 52], [98, 134]], [[138, 40], [334, 16], [330, 30], [150, 52]])}<path d={line([[52, 134], [90, 84], [124, 40], [138, 40]], 3, 3) + line([[334, 16], [350, 32], [366, 50]], 3, 3)} fill="none" stroke={ink} stroke-width="1.1" />
    {/* Rods with their blocks of paint; black grips stick out towards us. */}
    {([[[92, 72], [344, 40], '#e2583c', '#8a4a38'], [[66, 104], [372, 66], '#e4ddd6', '#a9a29d']] as [P, P, string, string][]).map(([p, q, c, d], z) => { const at = (t: number, v = 0): P => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + v], g = 1 + z * 0.3; return <g key={z}>
      <path d={line([p, at(0.5), q], 3, 1.6)} fill="none" stroke={ink} stroke-width="2.2" /><path d={line([at(0.1, -1.4), at(0.5, -1.4), at(1, -1.4)], 1, 1)} fill="none" stroke="#e6e4e1" stroke-width=".9" />
      <path d={poly([at(-0.09, -4 * g), at(0.05, -5 * g), at(0.05, 4 * g), at(-0.09, 5 * g)])} fill={ink} /><path d={line([at(-0.07, -1), at(0.03, -2)], 2, 1.5)} fill="none" stroke="#8d8882" stroke-width="1" />
      {[0.34, 0.6, 0.86].map(t => { const [x, y] = at(t), w = 8 * g, h = 13 * g; return <g key={t}>{facet([[x - w, y - h * 0.8], [x + w * 0.4, y - h], [x + w * 0.2, y + h], [x - w * 0.7, y + h * 0.9]], c)}{facet([[x + w * 0.4, y - h], [x + w, y - h * 0.7], [x + w * 0.7, y + h * 0.8], [x + w * 0.2, y + h]], d)}{edge([[x - w, y - h * 0.8], [x + w * 0.4, y - h], [x + w, y - h * 0.7], [x + w * 0.7, y + h * 0.8], [x - w * 0.7, y + h * 0.9]])}</g>; })}</g>; })}
    {/* The shot: a rust-red trail, and the ball in front of everything. */}
    {lock([[342, 12], [312, 40], [286, 74], [246, 100], [196, 108]], 15, '#de5f2c', '#b63d1a', '#3a1d1c', 9)}
    <path d={ring(180, 106, 18)} fill="#fbfafa" /><path d={slice(180, 106, 0, 18, 0.2, 2.5)} fill="#c4c1be" /><path d={poly([[172, 98], [184, 95], [190, 104], [182, 112], [171, 108]])} fill="#dd9a7a" />
    <path d={line([[162, 106], [167, 93], [180, 88], [193, 93], [198, 106], [193, 119], [180, 124], [167, 119], [162, 106], [167, 93]], 4, 3)} fill="none" stroke={ink} stroke-width="1.2" /><path d={line([[172, 98], [184, 95], [190, 104], [182, 112], [171, 108], [172, 98]], 2, 2) + line([[184, 95], [187, 89]], 2, 1.5) + line([[190, 104], [198, 104]], 2, 1.5) + line([[182, 112], [185, 122]], 2, 1.5) + line([[171, 108], [164, 113]], 2, 1.5)} fill="none" stroke={ink} stroke-width=".8" /><path d={n(9).map(i => `M${f(174 + i * 2.4)} ${f(121 - i * 0.7)}l${f(3 + r() * 2)} ${f(-6 - r() * 4)}`).join('')} stroke={ink} stroke-width=".6" />
    <path d={line([[150, 94], [146, 106], [151, 120]], 2, 3) + line([[142, 98], [139, 108], [143, 117]], 2, 3)} fill="none" stroke="#e6e4e1" stroke-width="1.2" /></>;
}

function Africana() {
  // Hand-painted signs, packed tight inside thick black forms, on a field split between red and yellow.
  const k = '#16110f', w = '#fbf6ea', red = '#f04b2b', yel = '#f9bd17', blue = '#1f5a96', green = '#1f8f6a', pur = '#7a3f9a', r = chance(9), j = (a: number) => (r() - 0.5) * a;
  // Every block is cut by hand: no two are equal.
  const block = (x: number, y: number, a: number, b: number): string => poly([[x + j(1.4), y + j(1.4)], [x + a + j(1.4), y + j(1.4)], [x + a + j(1.4), y + b + j(1.4)], [x + j(1.4), y + b + j(1.4)]]);
  const row = (y: number, h: number, step: number, gap: number, L = 150) => n(Math.ceil(L / step)).map(i => block(i * step, y, step - gap, h)).join('');
  const ticks = (y: number, h: number, step: number, L = 150) => n(Math.ceil(L / step)).map(i => `M${f(i * step + j(0.8))} ${f(y)}l${f(j(1.2))} ${h}`).join('');
  const zig = (y: number, h: number, step: number, L = 150) => `M0 ${y + h}${n(Math.ceil(L / step)).map(() => `l${step / 2} ${f(-h + j(1))}l${step / 2} ${f(h + j(1))}`).join('')}`;
  const Cloth = ({v}: {v: number}) => <>{v === 0 ? <>
      <path d={n(4).map(i => `M0 ${4 + i * 4.6}q40 ${f(j(5))} 75 0t75 0`).join('')} fill="none" stroke={w} stroke-width="1.9" /><path d={n(17).map(i => ring(5 + i * 9, 25, 3 + j(0.8))).join('')} fill="none" stroke={w} stroke-width="2" /><path d="M0 32h150v10H0z" fill={red} /><path d={row(32, 10, 11, 5.6)} fill={w} /><path d="M0 45h150v13H0z" fill={blue} /><path d={ticks(46, 11, 5)} stroke={k} stroke-width="1.8" /><path d="M40 45h18v13H40zM92 45h18v13H92z" fill={green} /><path d="M66 45h12v13H66z" fill={pur} /><path d="M41 46l16 11m0-11l-16 11M93 46l16 11m0-11l-16 11M67 46l10 11m0-11l-10 11" stroke={k} stroke-width="1.6" /><path d={row(61, 9, 10, 5)} fill={w} /><path d={row(61, 9, 10, 5.6)} fill={red} transform="translate(5 0)" /><path d="M0 73h150v13H0z" fill={blue} /><path d={ticks(74, 11, 3.6)} stroke={k} stroke-width="1.3" /><path d={zig(90, 10, 13)} fill="none" stroke={yel} stroke-width="3" /><path d={row(105, 6, 8, 3)} fill={w} /><path d="M0 116h150v14H0z" fill={red} /><path d={ticks(116, 14, 9)} stroke={k} stroke-width="3" /></>
    : v === 1 ? <>
      <path d="M0 0h150v15H0z" fill={yel} /><path d={ticks(0, 15, 6)} stroke={k} stroke-width="2.4" /><path d={n(11).map(i => poly([[2 + i * 14, 32 + j(2)], [8 + i * 14, 19 + j(2)], [14 + i * 14, 32 + j(2)]])).join('')} fill="none" stroke={w} stroke-width="2.6" stroke-linejoin="round" /><path d="M0 37h150v12H0z" fill={red} /><path d={zig(38, 9, 10)} fill="none" stroke={k} stroke-width="2.2" /><path d={row(53, 8, 7, 2.6)} fill={yel} /><path d="M0 65h150v14H0z" fill={green} /><path d={n(12).map(i => `M${i * 13} 66l11 12m0-12l-11 12`).join('')} stroke={w} stroke-width="1.8" /><path d={n(5).map(i => `M0 ${84 + i * 3.8}h150`).join('')} stroke={w} stroke-width="1.6" /><path d={n(13).map(i => ring(6 + i * 12, 109, 3.6)).join('')} fill={yel} /><path d="M0 117h150v13H0z" fill={blue} /><path d={ticks(118, 11, 4)} stroke={k} stroke-width="1.4" /></>
    : <>
      <path d={row(2, 10, 9, 4)} fill={w} /><path d="M0 16h150v14H0z" fill={blue} /><path d={zig(18, 9, 12)} fill="none" stroke={w} stroke-width="2.2" /><path d={n(14).map(i => ring(5 + i * 11, 37, 3)).join('')} fill="none" stroke={yel} stroke-width="2" /><path d="M0 44h150v11H0z" fill={red} /><path d={row(44, 11, 10, 6)} fill={w} /><path d={n(12).map(i => poly([[1 + i * 13, 73 + j(2)], [7 + i * 13, 60 + j(2)], [12 + i * 13, 73 + j(2)]])).join('')} fill={yel} /><path d="M0 78h150v12H0z" fill={pur} /><path d={ticks(79, 10, 5)} stroke={k} stroke-width="1.8" /><path d={n(4).map(i => `M0 ${95 + i * 4}q40 ${f(j(5))} 75 0t75 0`).join('')} fill="none" stroke={w} stroke-width="1.8" /><path d="M0 113h150v17H0z" fill={green} /><path d={row(114, 14, 12, 7)} fill={k} /></>}</>;
  const form = (id: string, d: string, v: number, t: string) => <g key={id}><path d={d} fill={k} stroke={k} stroke-width="9" stroke-linejoin="round" /><Clip id={id} d={d}><g transform={t}><Cloth v={v} /></g></Clip><path d={d} fill="none" stroke={k} stroke-width="3.4" stroke-linejoin="round" /></g>;
  // Leaves with a ladder of short strokes inside.
  const Leaf = ({x, y, a, s = 1, c = yel}: {x: number; y: number; a: number; s?: number; c?: string}) => <g transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}><path d="M0 0C-17-12-14-38 0-50 14-38 17-12 0 0z" fill={k} /><path d={n(9).map(i => `M${f(-4.5 + j(1))} ${-7 - i * 4}l${f(9 + j(1))} ${f(j(2))}`).join('')} stroke={c} stroke-width="2.3" /></g>;
  const grain = (x0: number, x1: number, c: string) => <path d={n(60).map(() => { const x = x0 + r() * (x1 - x0), y = r() * H; return `M${f(x)} ${f(y)}q${f(8 + r() * 12)} ${f(j(12))} ${f(20 + r() * 26)} ${f(j(18))}`; }).join('')} fill="none" stroke={c} stroke-width="1" opacity=".55" />;
  const dab = (c: string, count: number) => <path d={n(count).map(() => { const x = r() * W, y = r() * H, L = 6 + r() * 11, q = 1.6 + r() * 1.8; return `M${f(x)} ${f(y)}q${f(q)} ${f(L / 2)} ${f(j(4))} ${f(L)}q${f(-q * 1.6)} ${f(-L / 2)} ${f(-j(3))} ${f(-L)}z`; }).join('')} fill={c} />;
  return <><Bg c={red} /><path d="M186 0h174v130H178l5-40-3-44z" fill={yel} />{grain(-10, 160, '#ff7a55')}{grain(-10, 160, '#c9341a')}{grain(190, 350, '#ffd95e')}{grain(190, 350, '#dc9a08')}
    {dab(k, 30)}{dab('#3aa0c8', 14)}
    {form('a', 'M-6 -6h96Q112 34 88 70 60 104-6 112z', 0, 'translate(-20 -4) rotate(-9)')}
    {form('b', 'M128 136C150 108 126 84 146 54 166 22 214 34 240 -6H268C262 34 236 44 240 78 244 104 226 118 232 136z', 1, 'translate(112 6) rotate(-16) scale(1.15)')}
    {form('c', 'M284 -6h82v142h-44Q276 108 288 62 294 26 284-6z', 2, 'translate(276 -8) rotate(7)')}
    <path d="M96 136Q92 96 112 66T118 10" fill="none" stroke={k} stroke-width="5" stroke-linecap="round" /><Leaf x={106} y={84} a={-46} s={0.72} /><Leaf x={104} y={92} a={58} s={0.66} c={w} /><Leaf x={115} y={52} a={-40} s={0.62} c={w} /><Leaf x={114} y={58} a={52} s={0.7} /><Leaf x={118} y={18} a={12} s={0.6} />
    <path d="M262 136Q270 104 258 78" fill="none" stroke={k} stroke-width="5" stroke-linecap="round" /><Leaf x={264} y={112} a={42} s={0.6} c={w} /><Leaf x={259} y={82} a={-8} s={0.82} />
    <g stroke={k} stroke-width="2.6" stroke-linecap="round"><path d="M22 116l20 13M43 114l-20 15M66 112l14 14M82 108l-16 20M240 8l16 14M258 5l-16 19" /></g><path d="M30 113l8 16M246 5l6 18" stroke="#3aa0c8" stroke-width="1.6" /></>;
}

function Deco() {
  // Fans, steps and rays, drawn with a gold ruling pen.
  const g = '#cfa957', hi = '#f0d79a', d = '#0d1413', t = '#1f4a46', t2 = '#2f6f68', x = 104, y = 130;
  const fan = (u: number, v: number, R: number) => <g key={`${u}-${v}`}>{[1, 0.84, 0.68, 0.52, 0.36, 0.2].map((q, i) => <path key={q} d={ring(u, v, R * q)} fill={[t, d, t2, d, t, g][i]} stroke={g} stroke-width="1.1" />)}</g>;
  return <><Bg c="#17302e" />
    {n(25).map(i => { const a = Math.PI + i * Math.PI / 24; return <path key={i} d={slice(x, y, 60, 330, a - 0.036, a + 0.036)} fill={i % 2 ? g : t2} />; })}<path d={n(48).map(i => { const a = Math.PI + (i + 0.5) * Math.PI / 48; return `M${on(x, y, 60, a).map(f).join(' ')}L${on(x, y, 330, a).map(f).join(' ')}`; }).join('')} stroke={d} stroke-width=".9" />
    {[78, 70, 58, 50, 36, 28, 14].map((R, i) => <path key={R} d={ring(x, y, R)} fill={[d, g, d, t2, d, g, hi][i]} stroke={g} stroke-width="1" />)}<path d={n(24).map(i => { const a = Math.PI + (i + 0.5) * Math.PI / 24; return poly([on(x, y, 57, a - 0.05), on(x, y, 51, a), on(x, y, 57, a + 0.05)]); }).join('')} fill={hi} />
    {/* Stepped tower of lines. */}
    {[[0, 92], [12, 68], [24, 46], [36, 24], [47, 4]].map(([q, top], i) => <path key={i} d={`M${206 + q!} 130V${top}h${116 - 2 * q!}V130z`} fill={i % 2 ? t : d} stroke={g} stroke-width="1.6" />)}
    <path d={n(5).map(i => `M${257 + i * 3.6} 8V130`).join('')} stroke={hi} stroke-width="1.1" /><path d={n(8).map(i => `M246 ${54 + i * 9}l7-6M282 ${54 + i * 9}l-7-6`).join('')} stroke={g} stroke-width="1.5" /><path d={n(4).map(i => `M${209 + i * 3} 98V130M${319 - i * 3} 98V130M${221 + i * 3} 74V130M${307 - i * 3} 74V130`).join('')} stroke={g} stroke-width=".8" />
    {[340, 376].map(u => fan(u, 58, 22))}{[322, 358].map(u => fan(u, 76, 22))}{[340, 376].map(u => fan(u, 94, 22))}{[322, 358].map(u => fan(u, 112, 22))}{[340, 376].map(u => fan(u, 130, 22))}
    <path d="M0 122h360v8H0z" fill={d} /><path d="M0 121h360M0 124.5h360" stroke={g} stroke-width="1.3" /><path d={n(60).map(i => poly([[i * 6, 130], [3 + i * 6, 126], [6 + i * 6, 130]])).join('')} fill={g} /></>;
}

function Bauhaus() {
  // The weaving workshop, not the circles: a cloth on the loom, threads over and under, colour changing by steps. No curve at all, so
  // that it never looks like Astratto.
  const b = '#2a62c0', r = '#d8351f', y = '#f0bf1f', w = '#f1eee6', k = '#141414', gr = '#6f7480', S = 10, m = new Marks();
  const warp = [r, r, k, y, b, b, w, k, r, y, y, k, b, w, b, k, y, r, r, w, k, b, b, y, k, r, w, r, k, b, y, y, w, k, r, b], weft = [b, y, k, w, r, r, k, y, b, w, k, r, y];
  // Large stepped fields decide which thread is on top, and how fine the stripes are.
  const field = (u: number, v: number) => (u < 11 ? (u + v < 9 ? 0 : v > 8 ? 1 : 2) : u < 23 ? (v < 3 + Math.floor((u - 11) / 3) * 2 ? 3 : 1) : v > 11 - Math.floor((u - 23) / 2) ? 2 : u > 30 && v < 4 ? 1 : 0);
  for (let u = 0; u < 36; u++) for (let v = 0; v < 13; v++) { const x = u * S, z = v * S, over = (u + v) % 2 === 0, c1 = warp[u]!, c2 = weft[v]!, q = field(u, v);
    const col = (c: string, t: number) => { for (let i = 0; i < t; i++) m.add(c, `M${f(x + i * S / t + 0.5)} ${z}h${f(S / t - 1)}v${S}h${f(1 - S / t)}z`); }, line = (c: string, t: number) => { for (let i = 0; i < t; i++) m.add(c, `M${x} ${f(z + i * S / t + 0.5)}h${S}v${f(S / t - 1)}h-${S}z`); };
    if (q === 0) { if (over) col(c1 === k ? gr : c1, 3); else line(c2 === k ? w : c2, 3); } else if (q === 1) line(v % 3 === 0 ? w : v % 3 === 1 ? r : b, over ? 1 : 2); else if (q === 2) col(u % 4 < 2 ? y : u % 4 === 2 ? b : w, over ? 1 : 4); else { if (over) line(y, 4); else col(r, 2); } }
  // Two solid bars, off balance, and loose threads at the hem.
  return <><Bg c={k} />{m.fill()}<path d="M140 0h30v90h-30z" fill={k} /><path d="M144 0h22v86h-22z" fill={r} /><path d="M250 40h110v20H250z" fill={k} /><path d="M254 44h106v12H254z" fill={y} /><path d="M40 90h70v20H40z" fill={k} /><path d="M44 94h62v12H44z" fill={w} />
    <path d={n(9).map(i => `M${146.5 + i * 2.4} 3v80`).join('')} stroke="#a8200f" stroke-width=".7" /><path d={n(4).map(i => `M256 ${46.5 + i * 2.4}h104`).join('')} stroke="#c2930c" stroke-width=".7" /><path d={n(4).map(i => `M46 ${96.5 + i * 2.4}h58`).join('')} stroke="#bdb8aa" stroke-width=".7" /></>;
}

function Surrealismo() {
  // Soft bodies with no name on an endless plain, hung on threads, with shadows that agree with nothing.
  const cream = '#f6ecd8', k = '#1b2436', ru = '#a8322d', sand = '#dcae6b', sh = '#8f6136', r = chance(5);
  return <><Bg c="#2f6a80" /><path d="M0 0h360v22H0z" fill="#173b54" /><path d="M0 22h360v14H0z" fill="#235670" /><path d="M0 46h360v12H0z" fill="#8a8f93" /><path d="M0 56h360v14H0z" fill="#e79a72" /><path d="M0 68h360v62H0z" fill={sand} /><path d="M0 68q40-14 84-5t60 5zM238 68q50-16 122-9v9z" fill="#7d4d3c" /><path d="M0 100q90-14 190 4t170-6v32H0z" fill="#c99550" /><path d={n(60).map(() => { const y = 74 + r() * 54; return `M${f(r() * W)} ${f(y)}h${f((y - 60) * 0.35)}`; }).join('')} stroke={sh} stroke-width=".8" opacity=".6" />
    {/* A drooping form, folded over a stick. */}
    <path d="M70 116l110 9-96-1z" fill={sh} /><path d="M62 34v84" stroke="#5a3a28" stroke-width="4" /><path d="M18 42C30 14 86 12 104 32 122 52 96 54 98 78 99 100 80 98 82 76 83 58 66 54 52 62 38 72 44 96 32 98 18 100 28 74 20 64 12 56 14 50 18 42z" fill={cream} stroke={k} stroke-width="1.6" /><path d="M26 44C38 24 80 22 94 36 82 32 44 32 26 44z" fill="#fff" /><path d="M84 78c1-18-16-24-30-17M90 40c14 8 0 18 1 38" fill="none" stroke="#cbb48c" stroke-width="3" /><path d="M30 60q-6 8-2 22M46 58q-6 4-6 12" fill="none" stroke="#cbb48c" stroke-width="2.4" stroke-linecap="round" /><path d={ring(62, 38, 5)} fill={ru} stroke={k} stroke-width="1.4" /><path d="M62 38C96 4 128 22 126 60" fill="none" stroke={k} stroke-width="1" /><path d={ring(126, 62, 3)} fill={ru} />
    {/* A warped board that turns into water. */}
    <g>{n(5).map(v => n(9).map(u => { if ((u + v) % 2) return null; const at = (a: number, b: number): P => [136 + a * 11 + b * 7 + 4 * Math.sin(a + b), 76 + b * 9 + 7 * Math.sin(a * 0.75 + b * 0.5)]; return <path key={`${u}-${v}`} d={poly([at(u, v), at(u + 1, v), at(u + 1, v + 1), at(u, v + 1)])} fill={u % 4 === 0 ? ru : k} />; }))}</g>
    {/* Moon, egg and threads. */}
    <path d="M150 0v18M176 0v34M204 0v10M286 0v26" stroke={cream} stroke-width=".9" /><path d="M176 34C160 34 158 54 176 66 194 54 192 34 176 34z" fill={ru} stroke={k} stroke-width="1.4" /><path d="M170 40q-6 8 3 18" fill="none" stroke="#f0a08c" stroke-width="2.4" stroke-linecap="round" /><circle cx="150" cy="25" r="7" fill={cream} /><path d={slice(150, 25, 0, 7, -1.2, 1.9)} fill="#cbb48c" /><path d="M204 10l9 14h-18z" fill="#e8a95f" stroke={k} />
    <circle cx="286" cy="44" r="21" fill={cream} /><path d={slice(286, 44, 0, 21, -0.6, 2.3)} fill="#cbb48c" /><path d={n(6).map(i => slice(286, 44, 5 + i * 3, 5.8 + i * 3, 2.4 + i * 0.25, 5 + i * 0.1)).join('')} fill={k} /><path d="M262 47q24 12 48-6" fill="none" stroke={ru} stroke-width="2.4" />
    <path d="M286 104q-30 10-70 20 60 0 84-14z" fill={sh} /><path d="M270 106C262 84 282 78 288 92 292 76 316 74 314 96 330 92 336 112 316 114 300 118 276 118 270 106z" fill="#4f93a4" stroke={k} stroke-width="1.6" /><path d="M280 96q6-8 7 4M300 86q10 0 8 12M318 100q8 2 2 8" fill="none" stroke="#bfe3e6" stroke-width="2.4" stroke-linecap="round" /><path d={n(7).map(i => `M${336 + i * 3} ${112 + i * 2}V${60 + i * 7}`).join('')} stroke={k} stroke-width="1.4" /><path d={n(7).map(i => ring(336 + i * 3, 60 + i * 7, 2)).join('')} fill={ru} /></>;
}

function Pop() {
  // The printed page enlarged until the subject is gone: dots, bursts, speed lines and fat outlines.
  const k = '#161616', yel = '#ffd400', mag = '#d81e6a', cy = '#18a0e0', w = '#ffffff', gr = '#29b36a', dots = (x0: number, y0: number, x1: number, y1: number, s: number, size: (x: number, y: number) => number) => { let d = ''; for (let v = 0; y0 + v * s * 0.87 <= y1; v++) for (let u = 0; x0 + u * s <= x1; u++) { const x = x0 + u * s + (v % 2) * s / 2, y = y0 + v * s * 0.87, q = size(x, y); if (q > 0.35) d += ring(x, y, q); } return d; };
  const burst = (x: number, y: number, a: number, b: number, count: number, o = 0) => poly(n(count * 2).map(i => { const q = i % 2 ? a : b * (1 + 0.18 * Math.sin(i * 2.3)), t = i * Math.PI / count + o; return [x + q * 1.25 * Math.cos(t), y + q * Math.sin(t)] as P; }));
  return <><Bg c={yel} /><path d={dots(0, 0, 150, 130, 7, x => 3 - x / 52)} fill={mag} />
    <path d="M214 0h146v130H168z" fill={cy} /><path d={dots(176, 2, 360, 130, 6.4, (x, y) => (x > 214 - y * 0.354 + 4 ? 0.5 + y / 55 : 0))} fill={w} /><path d="M214-4L166 134" stroke={k} stroke-width="5" />
    <path d={n(22).map(i => { const a = i * Math.PI / 11 + 0.1; return poly([on(96, 66, 44, a - 0.05), on(96, 66, 160, a), on(96, 66, 44, a + 0.05)]); }).join('')} fill={k} />
    <path d={burst(100, 70, 36, 56, 13)} fill={k} /><path d={burst(96, 65, 36, 56, 13)} fill={w} stroke={k} stroke-width="3.5" stroke-linejoin="round" /><path d={burst(96, 65, 25, 39, 13, 0.1)} fill={mag} stroke={k} stroke-width="3" stroke-linejoin="round" /><path d={burst(96, 65, 12, 22, 9)} fill={yel} stroke={k} stroke-width="2.6" stroke-linejoin="round" />
    <path d="M226 140C200 92 238 86 232 56 228 26 268 14 284 38 302 64 268 74 290 94 306 108 322 84 344 92 372 104 360 140 360 140z" fill={k} transform="translate(5 5)" /><path d="M226 140C200 92 238 86 232 56 228 26 268 14 284 38 302 64 268 74 290 94 306 108 322 84 344 92 372 104 360 140 360 140z" fill={mag} stroke={k} stroke-width="4" /><path d="M244 58c-2-18 20-26 30-12M236 108c-2-14 8-20 10-30M322 102q12-6 20 2" fill="none" stroke={w} stroke-width="6" stroke-linecap="round" /><path d={dots(248, 84, 300, 130, 6, (x, y) => (y > 96 ? 1.9 : 0))} fill={k} opacity=".55" />
    <path d={poly([[300, 0], [360, 0], [360, 46], [334, 30], [342, 50], [306, 24], [318, 22]])} fill={gr} stroke={k} stroke-width="3.5" stroke-linejoin="round" /><path d={n(6).map(i => `M${314 + i * 8} 3l${8 + i} ${12 + i * 2}`).join('')} stroke={k} stroke-width="2" /></>;
}

// ---- Coro sintetico (ADR 0025): the world of singing synthesizers. Colours and cut facets only: never a character, a frame of a video or a logo.
// Drawn upright, in the shape of a phone, to be seen whole behind the page. The Shop shows their middle band: the subject passes there too.
const TW = 180, TH = 390;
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

function Straordinari() {
  // Working late: night in the window, the desk by day, and the things on it cut out like stickers with a white edge.
  const sticker = (x: number, y: number, s: number, tilt: number, edge: string, body: ComponentChildren) => <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${tilt}) scale(${s})`}><path d={edge} fill="#fffaf0" stroke="#fffaf0" stroke-width="6" stroke-linejoin="round" />{body}</g>;
  const coin = (x: number, y: number, s: number, tilt: number) => { const edge = poly(n(10).map(i => on(0, 0, 12, i * Math.PI / 5))); return sticker(x, y, s, tilt, edge, <><path d={edge} fill="#c98a2b" /><path d={poly(n(10).map(i => on(-1, -1, 10, i * Math.PI / 5)))} fill="#f2c65c" /><path d={poly(n(6).map(i => on(-1, -1, 10, Math.PI + i * Math.PI / 5)))} fill="#fbe09a" /><path d={poly(n(10).map(i => on(-1, -1, 5.5, i * Math.PI / 5)))} fill="#dba53f" /></>); };
  const letter = (x: number, y: number, s: number, tilt: number) => sticker(x, y, s, tilt, 'M-22-14H22V14H-22z', <><path d="M-22-14H22V14H-22z" fill="#b8325c" /><path d="M-22-14L0 4-22 14zM22-14L0 4 22 14z" fill="#a32a50" /><path d="M-22 14L0-2 22 14z" fill="#8c2144" /><path d="M-22-14H22L0 6z" fill="#d2496f" /></>);
  const mug = 'M-13-14H11V14H-11zM11-8L20-6 19 6 11 8z', pointer = 'M0 0L0 27 7 21 12 32 18 29 13 19 22 18z', dial = (R: number) => poly(n(12).map(i => on(0, 0, R, i * Math.PI / 6)));
  const clock = dial(21) + 'M-19-16L-10-25-5-20-15-11zM19-16L10-25 5-20 15-11zM-14 15L-18 25-11 21zM14 15L18 25 11 21z';
  const pane = 'M22 22H86V80H22zM94 22H158V80H94zM22 88H86V146H22zM94 88H158V146H94z';
  return <>{facets(5, 24, (_, y, q) => pickOf(['#e3b155', '#e9bb62', '#eec570', '#f3d083'], (1 - y / TH) * 0.6 + q * 0.4))}
    <path d="M12 12H168V156H12z" fill="#fffaf0" /><path d="M168 12V156H12l5-5H163V17z" fill="#e3c988" /><path d="M6 156H174V166H6z" fill="#fffaf0" /><path d="M10 166H170L166 171H14z" fill="#c98f35" />
    <Clip id="w" d={pane}>{facets(9, 20, (_, y, q) => pickOf(['#294170', '#21365e', '#1b2c4e', '#16233f'], (1 - y / 156) * 0.6 + q * 0.45), 8, 156)}
      <path d={n(34).map(i => spark(16 + (i * 53) % 148, 20 + (i * 37) % 124, 0.8 + (i % 4) * 0.5)).join('')} fill="#f3d083" />
      <g transform="translate(127 51) rotate(14) scale(0.92)"><path d="M4-28L-14-24-26-8-25 10-13 24 6 28 20 20 5 15-5 3-6-11 1-22z" fill="#f6e6bd" /><path d="M-26-8L-25 10-13 24-5 3-6-11zM-14-24L1-22-6-11z" fill="#e3c988" /><path d="M-13 24L6 28 20 20 5 15-5 3z" fill="#cfb06c" /></g></Clip>
    {letter(34, 178, 0.9, -13)}{letter(152, 224, 1.05, 16)}
    {sticker(72, 206, 1.55, -8, clock, <><path d={clock} fill="#8c2144" /><path d={dial(21)} fill="#b8325c" /><path d={poly(n(7).map(i => on(0, 0, 21, Math.PI + i * Math.PI / 6)))} fill="#d2496f" /><path d={dial(15.5)} fill="#fffaf0" /><path d={n(12).map(i => `M${on(0, 0, 13.5, i * Math.PI / 6).map(f).join(' ')}L${on(0, 0, i % 3 ? 12 : 10, i * Math.PI / 6).map(f).join(' ')}`).join('')} stroke="#1b2c4e" stroke-width="1.6" /><path d="M0 0L-7-6M0 0L4-10" stroke="#1b2c4e" stroke-width="3" stroke-linecap="round" /></>)}
    {sticker(136, 184, 1.35, 6, mug, <><path d="M11-8L20-6 19 6 11 8 11 4 15 3 15.5-3 11-4z" fill="#56758d" /><path d="M-13-14H11V14H-11z" fill="#8fa9bd" /><path d="M-13-14H-2L-3 14H-11z" fill="#b4c8d6" /><path d="M-13-14H11L9-9H-11z" fill="#4a1f1a" /></>)}
    {letter(38, 268, 1.2, 12)}{letter(116, 292, 1.5, -9)}{letter(28, 336, 1, -20)}{letter(154, 350, 1.15, 14)}{letter(84, 366, 1.2, 4)}
    {sticker(92, 252, 1.1, -8, pointer, <><path d={pointer} fill="#1b2c4e" /><path d="M0 0L0 27 7 21 9 15z" fill="#294170" /></>)}
    {coin(18, 232, 0.9, 30)}{coin(164, 268, 1, 12)}{coin(64, 308, 1.05, 40)}{coin(46, 300, 0.8, 0)}{coin(160, 316, 0.8, 20)}{coin(116, 336, 0.95, 50)}{coin(58, 344, 0.85, 10)}{coin(12, 298, 0.75, 0)}{coin(126, 376, 0.8, 30)}{coin(8, 372, 1, 15)}</>;
}

function Pista() {
  // A dance floor with nobody left on it: a mirror ball throwing one loud colour after another, down to the tiles.
  const x = 90, y = 176, R = 44, r = chance(23), m = new Marks(), rays = [['#f2e02c', '#c9b41a'], ['#f28a22', '#c4661a'], ['#e82bc4', '#a81b92'], ['#62d13a', '#3a9426']] as const;
  for (const i of n(20)) { const a = i * Math.PI / 10 + 0.08, b = a + Math.PI / 10 * 0.62, [light, deep] = rays[i % 4]!, mid = a + (b - a) * (0.4 + r() * 0.3); m.add(light, poly([[x, y], on(x, y, 300, a), on(x, y, 300, mid)])); m.add(deep, poly([[x, y], on(x, y, 300, mid), on(x, y, 300, b)])); }
  const floor = new Marks(), rows = [280, 286, 294, 305, 320, 340, 366, 400], at = (i: number, yy: number): P => [x + (i - 8) * (9 + (yy - 280) * 0.32), yy];
  for (const j of n(rows.length - 1)) for (const i of n(16)) { const [light, deep] = rays[(i * 3 + j * 5 + Math.floor(r() * 2)) % 4]!, a = at(i, rows[j]!), b = at(i + 1, rows[j]!), c = at(i + 1, rows[j + 1]!), d = at(i, rows[j + 1]!); if ((i + j) % 2) floor.add('#2a222b', poly([a, b, c, d])); else { floor.add(light, poly([a, b, d])); floor.add(deep, poly([b, c, d])); } }
  const ball = new Marks(), greys = ['#f7f2f6', '#cfc6d0', '#9d92a1', '#6a5f70', '#453c4a'], lat = 10, lon = 12, p = globe(x, y, R, lon, lat);
  for (const j of n(lat)) for (const i of n(lon)) { const q = (i / lon) * 0.55 + (j / lat) * 0.45 + (r() - 0.5) * 0.35, c = r() < 0.24 ? rays[Math.floor(r() * 4)]![0] : pickOf(greys, q); ball.add(c, poly([p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)])); }
  return <><path d="M0 0h180v390H0z" fill="#1c161c" />{m.fill()}{[96, 132, 172].map(q => <path key={q} d={`M0 0h180v390H0z${ring(x, y, q)}`} fill="#1c161c" fill-rule="evenodd" opacity=".26" />)}<path d="M0 278h180v112H0z" fill="#1c161c" />{floor.fill()}
    <path d={`M${x} 0V${y - R}`} stroke="#1c161c" stroke-width="5" /><path d={`M${x} 0V${y - R}`} stroke="#9d92a1" stroke-width="1.6" stroke-dasharray="5 3" /><path d={`M${x - 8} ${y - R - 8}h16v9h-16z`} fill="#6a5f70" stroke="#1c161c" stroke-width="2" /><path d={ring(x, y, R + 3)} fill="#1c161c" /><g stroke="#1c161c" stroke-width="1">{ball.fill()}</g>
    <path d={n(64).map(() => { const u = r() * TW, v = r() * 274, s = 1.4 + r() * 3, k = (r() - 0.5) * s; return Math.hypot(u - x, v - y) < R + 9 ? '' : poly([[u - s, v - s + k], [u + s, v - s], [u + s, v + s - k], [u - s, v + s]]); }).join('')} fill="#fbf6fa" /></>;
}

function Celeste() {
  // The paperwork of the heavens: forms spiralling down out of black space onto a torn parchment, a quill, a seal.
  const r = chance(41), ink = '#5a3322', edge = n(16).map((i): P => [i * 12, 232 + Math.sin(i * 0.9) * 8 + (r() - 0.5) * 10]), px = 104, py = 158, R = 36;
  const planet = new Marks(), tones = ['#e8c878', '#cf9a4c', '#a86a34', '#74432a', '#472a22'], p = globe(px, py, R, 9, 7);
  for (const j of n(7)) for (const i of n(9)) { const q = (i / 9) * 0.6 + (j / 7) * 0.4; planet.add(pickOf(tones, q + (r() - 0.5) * 0.22), poly([p(i, j), p(i + 1, j), p(i, j + 1)])); planet.add(pickOf(tones, q + 0.08 + (r() - 0.5) * 0.22), poly([p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)])); }
  const form = (u: number, v: number, s: number, tilt: number) => <g key={`${f(u)}-${f(v)}`} transform={`translate(${f(u)} ${f(v)}) rotate(${f(tilt)}) scale(${f(s)})`}><path d="M-8-11L7-12 9 0-7 1z" fill="#fbf3cf" /><path d="M-7 1L9 0 7 12-9 11z" fill="#dccb8c" /><path d="M-5-7l9-1M-5-3l10-1M-5 5l9 0" stroke={ink} stroke-width="1.6" /></g>;
  // One long spiral: wide and small far above, tight around the planet, and out over the sheet.
  const path = n(34).map(i => { const t = i / 33, a = -1.2 + t * 4.6 * Math.PI, wide = 72 - 14 * Math.sin(t * Math.PI); return {u: 90 + (px - 90) * Math.sin(t * Math.PI) + Math.cos(a) * wide, v: 14 + t * 206 + Math.sin(a) * 12, s: 0.55 + t * 0.5 + Math.sin(a) * 0.18, tilt: a * 40 + i * 23, front: Math.sin(a) > 0}; });
  const quill = (x: number, y: number, s: number, tilt: number, light: string, deep: string) => <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${s})`}><path d="M0 34L-3 20-11 8-12-10-6-28 2-42 3-8z" fill={light} /><path d="M0 34L4 18 11 4 12-14 8-30 2-42 1-8z" fill={deep} /><path d="M-11 8l8-2M-12-4l9-2M11 4l-8-2M12-8l-8-1" stroke="#0f0d14" stroke-width="1.4" /><path d="M2-40L0 34-2 48" fill="none" stroke="#fbf3cf" stroke-width="1.6" /></g>;
  const script = (x: number, y: number, w: number) => { let d = `M${x} ${y}`; for (let u = 0; u < w;) { const k = 3 + r() * 5; d += r() < 0.18 ? `m${f(k)} 0` : `q${f(k / 2)} ${f(-3 - r() * 5)} ${f(k)} 0`; u += k; } return d; };
  return <><path d="M0 0h180v390H0z" fill="#0f0d14" /><path d={n(130).map(() => spark(r() * TW, r() * 236, 0.5 + r() * r() * 2.4)).join('')} fill="#fbf3cf" />
    {path.filter(o => !o.front).map(o => form(o.u, o.v, o.s, o.tilt))}{planet.fill()}{path.filter(o => o.front).map(o => form(o.u, o.v, o.s, o.tilt))}
    <Clip id="p" d={`M0 390L${edge.map(q => q.map(f).join(' ')).join('L')}L180 390z`}>{facets(42, 26, (_, y, q) => pickOf(['#e9d78a', '#f0e09a', '#f5e9ae', '#faf1c6'], q * 0.75 + (1 - (y - 230) / 160) * 0.3), 215, 390)}</Clip><path d={curve(edge)} fill="none" stroke="#c9ae5c" stroke-width="2.6" />
    <path d={[[74, 262, 88], [66, 276, 98], [72, 290, 74], [66, 304, 96], [14, 330, 76], [14, 344, 88], [14, 358, 64], [14, 372, 80]].map(([x, y, w]) => script(x!, y!, w!)).join('')} fill="none" stroke={ink} stroke-width="1.8" stroke-linecap="round" />
    {quill(48, 236, 1.5, 22, '#8d97a8', '#5d6679')}<path d="M14 282L46 282 54 294 54 318 6 318 6 294z" fill="#2c3f63" /><path d="M14 282L25 282 20 318 6 318 6 294z" fill="#47608c" /><path d="M18 273h24v10H18z" fill="#b98238" />
    <g transform="translate(140 338) scale(1.9)"><path d="M-5 6L-9 22-3 18 1 23 3 6z" fill="#8a2436" /><path d={poly(n(18).map(i => on(0, 0, i % 2 ? 11 : 13.5, i * Math.PI / 9)))} fill="#b8324a" /><path d={poly(n(8).map(i => on(0, 0, 8, i * Math.PI / 4)))} fill="#d9566a" /><path d={poly(n(8).map(i => on(0, 0, i % 2 ? 2.4 : 6, i * Math.PI / 4)))} fill="#8a2436" /></g></>;
}

function Spartito() {
  // A song falling towards the keys: lanes, notes, and the bend of the voice drawn down through them.
  const r = chance(52), lane = 10, keys = 306, notes: [number, number, number][] = []; let y = -8, k = 9;
  while (y < keys) { const h = pickOf([10, 14, 20, 20, 30, 40], r()); notes.push([k, y, Math.min(h, keys - y) - 1.6]); y += h + (r() < 0.2 ? 9 : 0); k = Math.max(2, Math.min(15, k + Math.round((r() - 0.5) * 13))); }
  const black = (i: number) => [1, 3, 6, 8, 10].includes(i % 12), low = notes.filter((_, i) => i % 2 === 0).map(([a, b, c]): [number, number, number] => [a > 8 ? a - 6 : a + 5, b, c]);
  const box = (list: typeof notes, h?: number) => list.map(([a, b, c]) => `M${a * lane + 0.8} ${f(h ? b + c - h : b)}h8.4v${f(h ?? c)}h-8.4z`).join('');
  const voice = curve(notes.flatMap(([a, b, h]): P[] => { const x = a * lane + lane / 2; return [[x + 5 * (r() - 0.5), b + 1], [x - 2.4, b + h * 0.45], [x + 2.6, b + h * 0.8]]; }));
  return <><path d="M0 0h180v390H0z" fill="#0e2f36" /><path d={n(18).filter(black).map(i => `M${i * lane} 0h${lane}v${keys}h${-lane}z`).join('')} fill="#0a252b" /><path d={n(35).map(i => `M0 ${i * 9}h180`).join('')} stroke="#1a454d" stroke-width=".7" /><path d={n(9).map(i => `M0 ${i * 36 + 9}h180`).join('')} stroke="#2f6a72" stroke-width="1.3" />
    <path d={box(low)} fill="#1f6e74" /><path d={box(notes)} fill="#35b5ac" /><path d={box(notes.filter((_, i) => i % 5 === 2))} fill="#f2894e" /><path d={box(notes, 2.6)} fill="#b9f0e6" />
    <path d={voice} fill="none" stroke="#fff3d6" stroke-width="2.4" stroke-linecap="round" /><path d={`M0 ${keys - 3}h180v4H0z`} fill="#f2894e" />
    <path d={`M0 ${keys + 1}h180v50H0z`} fill="#dcebea" /><path d={n(12).map(i => `M${i * 15 + 15} ${keys + 1}v50`).join('')} stroke="#7ea3a5" stroke-width="1" /><path d={n(12).filter(i => ![2, 6, 9].includes(i)).map(i => `M${i * 15 + 10.5} ${keys + 1}h9v30h-9z`).join('')} fill="#12282c" /><path d={`M${notes.at(-1)![0] > 8 ? 120 : 45} ${keys + 1}h15v50h-15z`} fill="#35b5ac" opacity=".75" />
    <path d={`M0 ${keys + 51}h180v40H0z`} fill="#081d22" /><path d={n(30).map(i => `M${i * 6 + 1} 390v${f(-6 - r() * 22)}h4V390z`).join('')} fill="#2f8f93" /></>;
}

function Palco() {
  // The concert from the back rows: tall beams, and a sea of glow sticks coming up to us. No one on stage.
  const r = chance(71), far = new Marks(), near = new Marks(), close = new Marks(), tones = ['#4fd6d0', '#4fd6d0', '#f5d04a', '#f58a3c', '#f06a9b', '#eef4ff'];
  for (const j of n(15)) { const y = 236 + j * 7 + j * j * 0.42, gap = 5.5 + j * 1.25, len = 6 + j * 2.1; for (let x = r() * gap - 4; x < TW + 4; x += gap * (0.75 + r() * 0.5)) { const a = (r() - 0.5) * 0.7, y0 = y + (r() - 0.5) * 6; (j < 5 ? far : j < 10 ? near : close).add(pickOf(tones, r()), `M${f(x)} ${f(y0)}l${f(Math.sin(a) * len)} ${f(-Math.cos(a) * len)}`); } }
  const lamps = [18, 47, 76, 104, 133, 162], beam = (x: number, to: number, w: number, c: string) => <path key={`${x}${to}`} d={poly([[x - 2, 38], [x + 2, 38], [to + w, 226], [to - w, 226]])} fill={c} opacity=".5" />;
  return <><path d="M0 0h180v390H0z" fill="#12123a" /><path d={poly([[14, 222], [30, 70], [150, 70], [166, 222]])} fill="#1f2163" /><path d={n(9).map(i => `M${34 + i * 12.6} ${210 - [40, 74, 96, 60, 118, 82, 100, 54, 34][i]!}h10v${[40, 74, 96, 60, 118, 82, 100, 54, 34][i]!}h-10z`).join('')} fill="#3a3f9e" /><path d={n(9).map(i => `M${34 + i * 12.6} ${210 - [40, 74, 96, 60, 118, 82, 100, 54, 34][i]!}h10v4h-10z`).join('')} fill="#8f98f0" />
    {beam(18, 44, 20, '#2c6f9e')}{beam(47, 8, 17, '#7a3f8f')}{beam(76, 104, 18, '#2c8f92')}{beam(104, 70, 18, '#9e4a63')}{beam(133, 172, 17, '#2c8f92')}{beam(162, 134, 20, '#2c6f9e')}
    <path d="M0 14h180M0 28h180" stroke="#5a62b8" stroke-width="2" /><path d={n(16).map(i => `M${i * 12} ${i % 2 ? 14 : 28}l12 ${i % 2 ? 14 : -14}`).join('')} stroke="#5a62b8" stroke-width="1.4" /><path d={lamps.map(x => `M${x - 6} 28h12l-2.5 11h-7z`).join('')} fill="#eef4ff" />
    <path d="M10 210h160l8 12H2z" fill="#3a3f9e" /><path d="M0 222h180v7H0z" fill="#8f98f0" /><path d="M0 229h180v161H0z" fill="#0b0b28" />{far.line(1.6)}{near.line(3)}{close.line(5)}</>;
}

function Interferenza() {
  // A lost signal: a play sign cut in strips, its echoes sliding up and down the screen, colours out of register.
  const r = chance(88), slip = [6, 7, 15, 16, 17, 25, 26], sign = (cx: number, cy: number, R: number) => { const strips = n(Math.ceil(R / 2.5)).map(j => ({y: cy - R + j * 5, off: slip.includes(j) ? (j % 2 ? 24 : -20) : (r() - 0.5) * 2}));
    return {disc: (dx: number) => strips.map(({y, off}) => { const h = Math.sqrt(Math.max(0, R * R - (y + 2.5 - cy) ** 2)); return h ? `M${f(cx - h + off + dx)} ${f(y)}h${f(2 * h)}v5h${f(-2 * h)}z` : ''; }).join(''),
      play: strips.map(({y, off}) => { const q = 1 - Math.abs(y + 2.5 - cy) / (R * 0.6); return q > 0 ? `M${f(cx - R * 0.32 + off)} ${f(y)}h${f(R * q)}v5h${f(-R * q)}z` : ''; }).join('')}; };
  const bar = (count: number, wide = 8) => n(count).map(() => { const w = 6 + Math.floor(r() * wide) * 6; return `M${Math.floor(r() * 32) * 6 - 12} ${Math.floor(r() * 78) * 5}h${w}v5h${-w}z`; }).join('');
  const main = sign(90, 195, 62), up = sign(66, 58, 44), down = sign(118, 330, 44);
  return <><path d="M0 0h180v390H0z" fill="#1a1420" /><path d={n(78).map(j => `M0 ${j * 5 + 0.5}h180`).join('')} stroke="#2b2236" stroke-width="1.6" /><path d={bar(70)} fill="#3b2d4c" />
    <path d={up.disc(0)} fill="#256a78" /><path d={up.play} fill="#1a1420" /><path d={down.disc(0)} fill="#8d2242" /><path d={down.play} fill="#1a1420" />
    <path d={bar(16)} fill="#8d2242" /><path d={bar(16)} fill="#256a78" /><path d={bar(9)} fill="#e23d63" /><path d={bar(7)} fill="#f2b441" /><path d={bar(6)} fill="#f4eef2" />
    <path d={main.disc(-8)} fill="#3fc3cf" /><path d={main.disc(8)} fill="#e23d63" /><path d={main.disc(0)} fill="#f4eef2" /><path d={main.play} fill="#1a1420" /></>;
}

const HEART = 'M0 9C-15-1-10-13 0-5 10-13 15-1 0 9z';
const BUBBLE = 'M-15-11H15Q19-11 19-7V7Q19 11 15 11H-2L-10 19-9 11H-15Q-19 11-19 7V-7Q-19-11-15-11z';
const place = (x: number, y: number, s: number, tilt: number, body: ComponentChildren) => <g key={`${f(x)}-${f(y)}`} transform={`translate(${f(x)} ${f(y)}) rotate(${f(tilt)}) scale(${f(s)})`}>{body}</g>;

function Diretta() {
  // On air alone at night: a microphone in a ring of light, and the chat floating up over loud polka dots.
  const k = '#2a1cb0', dots = (c: string, step: number, size: (y: number) => number, off = 0) => <path d={n(Math.ceil(TH / step) + 1).map(j => n(Math.ceil(TW / step) + 2).map(i => { const y = j * step + off, s = size(y); return s > 0.3 ? ring((i - 0.5 + (j % 2) / 2) * step, y, s) : ''; }).join('')).join('')} fill={c} />;
  const bubble = (x: number, y: number, s: number, tilt: number, c: string, body: ComponentChildren) => place(x, y, s, tilt, <><path d={BUBBLE} fill="#ff2f8e" transform="translate(-2.4 1.6)" /><path d={BUBBLE} fill={c} transform="translate(1.6 1.2)" /><path d={BUBBLE} fill="none" stroke={k} stroke-width="2.4" stroke-linejoin="round" />{body}</>);
  const heart = (c: string, s = 0.8) => <g transform={`scale(${s})`}><path d={HEART} fill={c} transform="translate(1.8 1.2)" /><path d={HEART} fill="none" stroke={k} stroke-width="2.4" /></g>, wait = <path d={ring(-9, 0, 2.6) + ring(0, 0, 2.6) + ring(9, 0, 2.6)} fill={k} />, cross = <path d="M-6-6L6 6M6-6L-6 6" stroke="#e8285a" stroke-width="4.5" stroke-linecap="round" />, bars = <path d="M-10 3V-3M-5 6V-6M0 3V-3M5 7V-7M10 3V-3" stroke={k} stroke-width="2.6" stroke-linecap="round" />;
  return <><path d="M0 0h180v390H0z" fill="#ee5064" />{dots('#4a55e0', 22, () => 5.4)}{dots('#6a1f9e', 11, y => Math.max(0, (y - 215) / 24), 4)}{dots('#6a1f9e', 11, y => Math.max(0, (70 - y) / 14), 4)}
    <circle cx="90" cy="192" r="60" fill={k} /><circle cx="90" cy="192" r="50" fill="none" stroke="#fff3c4" stroke-width="13" /><circle cx="90" cy="192" r="43.5" fill="#7a35d8" /><path d={n(12).map(i => { const a = i * Math.PI / 6; return poly([[90, 192], on(90, 192, 43, a), on(90, 192, 43, a + Math.PI / 12)]); }).join('')} fill="#9550ee" /><path d={n(24).map(i => { const a = i * Math.PI / 12; return `M${on(90, 192, 46, a).map(f).join(' ')}L${on(90, 192, 54, a).map(f).join(' ')}`; }).join('')} stroke="#f6cf5e" stroke-width="1.6" />
    <path d="M86 238h8v88h-8z" fill="#2fc0e0" stroke={k} stroke-width="3" /><path d="M62 190v14q0 28 28 28t28-28v-14" fill="none" stroke={k} stroke-width="10" /><path d="M62 190v14q0 28 28 28t28-28v-14" fill="none" stroke="#2fc0e0" stroke-width="4.5" />
    <path d="M70 166a20 20 0 0 1 40 0v34a20 20 0 0 1-40 0z" fill="#36e0f0" transform="translate(-4 1)" /><path d="M70 166a20 20 0 0 1 40 0v34a20 20 0 0 1-40 0z" fill="#ff5fae" transform="translate(2.4 1.6)" /><path d="M72 181h40v20a19 19 0 0 1-38 0z" fill="#d92f8e" /><path d={n(6).map(j => n(6).map(i => ring(77 + i * 6 + (j % 2) * 3, 186 + j * 5.4, 1.3)).join('')).join('')} fill="#8a1f9e" /><path d="M70 166a20 20 0 0 1 40 0v34a20 20 0 0 1-40 0z" fill="none" stroke={k} stroke-width="3.4" /><path d="M72 160h36M71 168h38M75 153h30M80 147v32M90 145v34M100 147v32" stroke={k} stroke-width="1.6" /><path d="M70 180h40" stroke={k} stroke-width="3.4" /><path d="M76 160q2-9 9-11" fill="none" stroke="#ffd3ea" stroke-width="3.4" stroke-linecap="round" /><circle cx="90" cy="194" r="4.4" fill="#ffe14a" stroke={k} stroke-width="2" />
    {bubble(40, 118, 1.15, -8, '#ffe14a', heart('#e8285a'))}{bubble(138, 104, 1.2, 9, '#fff6fb', wait)}{bubble(66, 66, 0.95, 6, '#5fd6f0', bars)}{bubble(132, 48, 0.85, -10, '#ffe14a', cross)}{bubble(28, 34, 0.75, -4, '#fff6fb', heart('#ff5fae', 0.7))}{bubble(152, 256, 0.9, 12, '#5fd6f0', heart('#ffe14a'))}{bubble(26, 262, 0.95, -12, '#fff6fb', wait)}
    {[[92, 24, 0.7, 12, '#ffe14a'], [166, 74, 0.6, -14, '#5fd6f0'], [14, 88, 0.6, 18, '#ffb0d8'], [98, 108, 0.8, -6, '#fff6fb'], [166, 150, 0.8, 14, '#ffe14a'], [14, 178, 0.75, -16, '#5fd6f0'], [54, 290, 0.6, 10, '#ffb0d8'], [128, 296, 0.6, -10, '#ffe14a']].map(([x, y, s, a, c]) => place(x as number, y as number, s as number, a as number, <><path d={HEART} fill={c as string} transform="translate(2.2 1.4)" /><path d={HEART} fill="none" stroke={k} stroke-width="2.6" /></>))}
    <path d="M0 322H180V390H0z" fill={k} /><path d="M6 328H174V390H6z" fill="#4a22a0" /><path d="M6 328H174V332H6z" fill="#7a4ae0" /><path d={n(8).map(i => `M${20 + i * 20} 340v40`).join('')} stroke={k} stroke-width="4" stroke-linecap="round" />{n(8).map(i => <path key={i} d={`M${13 + i * 20} ${344 + (i * 13) % 27}h14v8h-14z`} fill={['#ff5fae', '#ffe14a', '#5fd6f0'][i % 3]} stroke={k} stroke-width="1.8" />)}<path d={n(130).map(i => `M0 ${i * 3 + 1}h180`).join('')} stroke="#ff9ad0" stroke-width=".7" opacity=".16" /></>;
}

function Piccioni() {
  // Heads in the air. The park is dense as a snapshot, made of leaves and blades; the pigeons are cartoons cut out and stuck on it.
  const r = chance(64), k = '#1b1720', twigs = new Map<number, string[]>(), perch: P[] = [];
  const grow = (x: number, y: number, a: number, len: number, w: number) => { const u = x + Math.cos(a) * len, v = y + Math.sin(a) * len, bend = (r() - 0.5) * len * 0.3; const key = Math.max(1, Math.round(w)); twigs.set(key, [...twigs.get(key) ?? [], `M${f(x)} ${f(y)}Q${f((x + u) / 2 - Math.sin(a) * bend)} ${f((y + v) / 2 + Math.cos(a) * bend)} ${f(u)} ${f(v)}`]);
    if (w < 3 && w > 1.2 && u > 8 && u < 172 && v > 12) perch.push([u, v]); if (w < 1) return; for (const q of r() < 0.25 ? [-1, 0, 1] : [-1, 1]) grow(u, v, a + q * (0.28 + r() * 0.42), len * (0.68 + r() * 0.2), w * 0.66); };
  grow(158, 330, -1.75, 74, 11); grow(150, 262, -2.55, 58, 7); grow(152, 214, -1.0, 34, 4);
  const leaves = new Marks(), greens = ['#24401f', '#34582a', '#4a7336', '#668f45', '#8aae5c', '#b3cc7f'];
  for (const [cx, cy, R, count] of [[12, 286, 34, 200], [58, 296, 26, 140], [100, 290, 30, 160], [146, 296, 34, 180]] as const) for (let i = 0; i < count; i++) { const a = r() * 2 * Math.PI, q = Math.sqrt(r()) * R, x = cx + Math.cos(a) * q * 1.15, y = cy + Math.sin(a) * q * 0.8, l = 2 + r() * 2.6, t = r() * 3; leaves.add(pickOf(greens, 0.35 - (y - cy) / R * 0.5 + (r() - 0.5) * 0.6), poly([on(x, y, l, t), on(x, y, l * 0.45, t + 1.6), on(x, y, l, t + Math.PI), on(x, y, l * 0.45, t - 1.6)])); }
  const blades = new Marks(); for (let i = 0; i < 760; i++) { const v = 306 + Math.pow(r(), 0.8) * 92, u = r() * 184 - 2, h = 3 + (v - 300) * 0.1; blades.add(pickOf(['#3c5f26', '#55802f', '#6f9c3a', '#8fb84c', '#b7d46e'], r()), `M${f(u)} ${f(v)}l${f((r() - 0.5) * h * 0.7)} ${f(-h)}`); }
  const blur = n(26).map(() => ring(r() * TW, 226 + r() * 60, 3 + r() * 8)).join(''), sky = n(20).map(j => <path key={j} d={`M0 ${j * 15}h180v16H0z`} fill={['#6f9fd2', '#76a5d6', '#7dabd9', '#85b1dc', '#8db7df', '#95bde2', '#9dc2e4', '#a5c8e7', '#adcde9', '#b5d2eb', '#bdd7ed', '#c4dbef', '#cbdff0', '#d1e3f2', '#d7e6f3', '#dce9f4', '#e0ebf5', '#e4edf5', '#e7eff6', '#eaf1f7'][j]} />);
  const BODY = 'M-17 2Q-11-9 1-9 4-17 10-18 16-18 17-12L21-9.5 16.5-8.5Q17 4 4 8L-6 8-21 13-25 10z', WING = 'M-13 2Q-5-6 6-4 5 5-5 6L-21 10z';
  const pigeon = (x: number, y: number, s: number, flip: boolean, body: string, wing: string) => <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} stroke-linejoin="round" stroke-linecap="round"><path d="M-1 8l-1 7h5M4 7l1 8h5" fill="none" stroke={k} stroke-width="4.2" /><path d="M-1 8l-1 7h5M4 7l1 8h5" fill="none" stroke="#f0523e" stroke-width="1.8" /><path d={BODY} fill={body} stroke={k} stroke-width="3" /><path d="M2-9.500Q8-4 16-7L15-1Q7 3-1-6z" fill="#3fb08c" /><path d="M1-9Q4-17 10-18 16-18 17-12L16.5-8.500Q10-5 1-9z" fill="#5a6478" /><path d={WING} fill={wing} stroke={k} stroke-width="1.8" /><path d="M-15 5L-3 0M-17 8L-3 4" stroke={k} stroke-width="1.8" /><path d="M16.8-12.500L22-9.3 16.3-8z" fill="#f2b632" stroke={k} stroke-width="1.4" /><circle cx="11.8" cy="-13" r="3" fill="#fff" stroke={k} stroke-width="1.3" /><circle cx="12.6" cy="-12.8" r="1.2" fill={k} /></g>;
  const feather = (x: number, y: number, s: number, tilt: number, c: string) => place(x, y, s, tilt, <><path d="M0 16Q-8 4-5-8-3-15 1-18 4-14 6-7 8 4 0 16z" fill={c} stroke={k} stroke-width="2.6" stroke-linejoin="round" /><path d="M1-15L0 23M0 4l-4-4M0 0l4-5" fill="none" stroke={k} stroke-width="1.6" stroke-linecap="round" /></>);
  return <>{sky}<g fill="#f4f8fb" opacity=".4"><path d={n(34).map(i => ring(20 + (i % 17) * 5.4 + r() * 8, 58 + r() * 14 - Math.abs((i % 17) - 8) * -0.8, 5 + r() * 8)).join('')} /><path d={n(22).map(i => ring(96 + (i % 11) * 7 + r() * 6, 128 + r() * 10, 4 + r() * 7)).join('')} /></g>
    <path d="M0 214H22V310H0zM26 190H48V310H26zM52 232H78V310H52zM82 206H98V310H82zM102 244H130V310H102zM134 222H180V310H134z" fill="#8b9dac" /><path d="M26 190H33V310H26zM82 206H88V310H82zM52 232H60V310H52zM134 222H146V310H134z" fill="#aab8c3" /><path d={[[2, 217, 7], [35, 193, 4], [62, 235, 5], [90, 209, 3], [104, 247, 9], [148, 225, 10]].map(([x, y, c]) => n(16).map(j => n(c!).map(i => r() < 0.72 ? `M${x! + i * 3} ${y! + j * 5}h1.800v3h-1.800z` : '').join('')).join('')).join('')} fill="#5f7384" /><path d={blur} fill="#cfd9de" opacity=".25" />
    <path d="M0 290H180V390H0z" fill="#3c5f26" />{leaves.fill()}<path d="M0 306H180V390H0z" fill="#4c742c" />{blades.line(1.4)}<path d="M64 390Q86 340 72 309H79Q104 340 110 390z" fill="#b9a988" /><path d={n(120).map(() => { const v = 312 + r() * 78, m = 75.5 + (v - 309) * 0.14, w = 3 + (v - 309) * 0.24; return `M${f(m + (r() - 0.5) * 2 * w)} ${f(v)}h1.600v1h-1.600z`; }).join('')} fill="#8a7a5e" />
    {[...twigs].map(([w, p]) => <path key={w} d={p.join('')} fill="none" stroke={w > 4 ? '#332a28' : '#41352f'} stroke-width={w} stroke-linecap="round" />)}<path d="M150 390Q158 360 153 326L163 324Q168 362 180 390z" fill="#332a28" /><path d="M157 330q6 24 12 56M160 300q-3-30-9-52" fill="none" stroke="#5e4e45" stroke-width="1.4" />
    <path d={perch.filter((_, i) => i % 5 === 1).slice(0, 12).map(([x, y]) => poly([[x - 7, y + 2], [x - 2, y - 5], [x + 3, y - 10], [x + 6, y - 7], [x + 4, y - 1], [x - 1, y + 1]])).join('')} fill="#1f2226" />
    <path d="M176 238Q110 214 0 226" fill="none" stroke="#332a28" stroke-width="6" stroke-linecap="round" /><path d="M60 222L44 206M96 221l14-16" stroke="#332a28" stroke-width="2.6" stroke-linecap="round" />
    {pigeon(82, 190, 2.2, false, '#b9c2cf', '#8893a6')}{pigeon(22, 206, 1.2, true, '#f3f1ea', '#cfd0cc')}{pigeon(36, 344, 1.6, false, '#b9c2cf', '#8893a6')}{pigeon(132, 360, 1.8, true, '#c9a27c', '#9c7650')}
    {feather(120, 40, 1.3, 34, '#e8402f')}{feather(22, 28, 1, -28, '#f2b632')}{feather(92, 296, 1.1, -40, '#e8402f')}{feather(158, 150, 0.9, 24, '#f2b632')}{feather(46, 122, 0.9, 60, '#e8402f')}</>;
}

function Silicio() {
  // A machine that would like to love. Mixed media: a one-bit drawing on a lit screen, red pencil that has not become anything yet, and roses already in full colour.
  const r = chance(29), red = ['#4d0a16', '#7d1424', '#a81d31', '#cf3040', '#ee5a60'], white = ['#6f6470', '#a79aa8', '#cfc4cd', '#ece4ea', '#ffffff'];
  const rose = (x: number, y: number, s: number, tilt: number, c: string[]) => place(x, y, s, tilt, <>{[[17, 7, 1], [13.5, 6, 2], [10, 6, 3], [7, 5, 2], [4.6, 4, 3]].map(([R, m, tone], j) => <g key={j}>{n(m!).map(i => { const a = i * 2 * Math.PI / m! + j * 0.6, w = Math.PI / m! * 1.35, p = on(0, 0, R! * 0.86, a - w), q = on(0, 0, R! * 0.86, a + w), h = on(0, 0, R! * 1.32, a), l = on(0, 0, R! * 1.1, a); return <g key={i}><path d={`M0 0L${p.map(f).join(' ')}Q${h.map(f).join(' ')} ${q.map(f).join(' ')}z`} fill={c[tone!]} stroke={c[0]} stroke-width=".7" /><path d={`M${p.map(f).join(' ')}Q${h.map(f).join(' ')} ${q.map(f).join(' ')}Q${l.map(f).join(' ')} ${p.map(f).join(' ')}z`} fill={c[Math.min(4, tone! + 1)]} /></g>; })}</g>)}<path d="M-2 0Q-1-3 2-2 4 1 1 3-3 3-3 0" fill="none" stroke={c[0]} stroke-width="1.1" stroke-linecap="round" /></>);
  const sketch = (x: number, y: number, s: number) => { const at = (R: number, a: number): P => [x + Math.cos(a) * R * s, y + Math.sin(a) * R * s * 0.94], turn = (R0: number, R1: number, a0: number, a1: number) => n(9).map(i => at(R0 + (R1 - R0) * i / 8 + Math.sin(i * 2.4) * 1.2, a0 + (a1 - a0) * i / 8)); return pencil(r, turn(2, 9, 0, 9), 2, 1.6 * s) + pencil(r, turn(10, 16, 1, 7.6), 3, 2.2 * s) + pencil(r, turn(15, 19, 3, 9.6), 2, 2.6 * s) + pencil(r, [[x, y + 17 * s], [x + 3 * s, y + 34 * s], [x - 2 * s, y + 52 * s]], 3, 3 * s) + pencil(r, [[x + 2 * s, y + 32 * s], [x + 14 * s, y + 22 * s], [x + 22 * s, y + 28 * s], [x + 2 * s, y + 34 * s]], 2, 2 * s); };
  // Four pixels to a line of the old screen: a heart, half of it dithered away.
  const bits = ['..XXX...XXX..', '.XXXXX.XXXXX.', 'XX..XXXXXXXXX', 'XX.XXXXXXXXXX', 'XXXXXXXXXXXXX', '.XXXXXXXXXXX.', '..XXXXXXXXX..', '...XXXXXXX...', '....XXXXX....', '.....XXX.....', '......X......'], px = 4.4, heart = bits.map((row, j) => [...row].map((c, i) => c === 'X' && !(i > 6 && (i + j) % 2) ? `M${f(61.4 + i * px)} ${f(143 + j * px)}h${px}v${px}h-${px}z` : '').join('')).join('');
  const note = 'M0 0h3v12h-3zM0 0h9v3h-9zM6 0h3v10h-3zM-4 10h7v5h-7zM2 8h7v5h-7z', frame = 'M28 124H152Q156 124 156 128V222H24V128Q24 124 28 124z';
  return <><path d="M0 0h180v390H0z" fill="#0c0b14" />{[150, 128, 106, 86].map((q, i) => <path key={q} d={ring(90, 172, q)} fill={['#13111f', '#1a172b', '#231f3a', '#2e294b'][i]} />)}
    <path d={sketch(38, 40, 1.3) + sketch(140, 34, 1.15) + sketch(90, 66, 1) + sketch(12, 250, 0.9) + sketch(168, 252, 0.95)} fill="none" stroke="#e0384a" stroke-width=".9" stroke-linecap="round" /><path d={pencil(r, [[2, 116], [50, 108], [128, 112], [178, 104]], 3, 5) + pencil(r, [[88, 118], [86, 100], [90, 84]], 3, 4)} fill="none" stroke="#e0384a" stroke-width=".8" />
    <path d={frame} fill="#050409" stroke="#3a3650" stroke-width="1.6" /><path d="M32 132H148V214H32z" fill="#fbfaff" /><path d={heart} fill="#0c0b14" /><path d={note} transform="translate(44 146)" fill="#0c0b14" /><path d={note} transform="translate(130 166)" fill="#0c0b14" /><path d={n(24).map(i => i % 5 === 3 ? '' : `M${38 + i * 4.4} 203h3v3h-3z`).join('')} fill="#0c0b14" /><path d="M64.2 203h3v3h-3zM68.6 203h3v3h-3zM73 203h3v3h-3zM77.4 203h3v3h-3z" fill="#e0384a" />
    <path d="M24 222H156L174 242H6z" fill="#4b4760" /><path d="M24 222H156L158 225H22z" fill="#050409" /><path d="M34 227H146L153 236H27z" fill="#15131f" /><path d={n(4).map(j => `M${33 - j * 1.5} ${228.4 + j * 2}H${147 + j * 1.5}`).join('')} stroke="#8d88ae" stroke-width="1.1" stroke-dasharray="4.4 1.6" /><path d="M6 242H174V246H6z" fill="#8d88ae" />
    <path d="M44 246Q30 276 40 306T26 390M90 246Q84 276 92 296T88 390M136 246Q152 278 142 308T158 390" fill="none" stroke="#1d4636" stroke-width="4.5" />{[[34, 276, 150], [98, 280, -20], [146, 278, -30], [60, 300, 20], [120, 298, 170]].map(([x, y, a]) => place(x!, y!, 1.2, a!, <><path d="M0 0Q8-11 22-6 14 7 0 0z" fill="#2c6b4f" stroke="#10281f" stroke-width="1" /><path d="M0 0Q10-4 22-6" fill="none" stroke="#6fae8c" stroke-width="1" /></>))}
    {rose(38, 306, 1.35, 10, red)}{rose(92, 294, 1.1, 50, white)}{rose(144, 308, 1.4, 30, red)}{rose(10, 344, 1.2, 0, white)}{rose(170, 350, 1.2, 45, white)}{rose(68, 342, 1.6, 70, red)}{rose(120, 350, 1.4, 15, white)}{rose(34, 382, 1.5, 25, white)}{rose(90, 386, 1.4, 60, red)}{rose(146, 388, 1.55, 5, red)}</>;
}

function Panetteria() {
  // Morning at the baker's, drawn like a cartoon of the 2000s: flat pink, white chalk doodles, a thin dark line and one hard shade.
  const crust = '#c9793a', light = '#eab068', deep = '#96502a', cream = '#fff3e2', k = '#5a2030';
  const baguette = (x: number, y: number, s: number, tilt: number) => place(x, y, s, tilt, <><path d="M-10-58Q0-76 10-58L12 56Q0 74-12 56z" fill={deep} /><path d="M-10-58Q0-76 7-60L8 54Q-2 70-12 56z" fill={crust} /><path d="M-10-58Q0-76 10-58L12 56Q0 74-12 56z" fill="none" stroke={k} stroke-width="1.7" /><path d="M-8-54Q-3-66 1-60L1 52Q-6 60-9 52z" fill={light} /><path d={n(6).map(i => `M-8 ${-40 + i * 17}Q0 ${-50 + i * 17} 9 ${-50 + i * 17}Q4 ${-40 + i * 17}-8 ${-40 + i * 17}z`).join('')} fill={cream} /></>);
  const croissant = (x: number, y: number, s: number, tilt: number) => place(x, y, s, tilt, <><path d="M-24 10Q-22-12 0-15 22-12 24 10 18 14 14 8 8-1 0-1T-14 8Q-18 14-24 10z" fill={crust} stroke={k} stroke-width="3.2" stroke-linejoin="round" /><path d="M-24 10Q-22-4-15-9L-8 1Q-13 4-15 9-19 13-24 10zM-5-14Q0-16 5-14L4-1H-4zM24 10Q22-4 15-9L8 1Q13 4 15 9 19 13 24 10z" fill={light} /><path d="M-14-9L-8 1M-5-14L-4-1M5-14L4-1M14-9L8 1" stroke={k} stroke-width="1.3" /></>);
  const bun = (x: number, y: number, s: number, tilt: number) => place(x, y, s, tilt, <><path d="M-20 6Q-20-14 0-15 20-14 20 6 18 13 0 13T-20 6z" fill={crust} stroke={k} stroke-width="2.6" /><path d="M-17 2Q-15-12 1-13 12-12 15-4 4-8-3-2T-17 2z" fill={light} /><path d="M-9-7L-3 1M-1-10L4-1M8-8L11-2" stroke={cream} stroke-width="3" stroke-linecap="round" /></>);
  const doodles = ['M-24 5Q-27-1-20-3L17-8Q24-8 23-2 22 3 15 4L-18 9Q-23 9-24 5zM-13-3l5 7M-3-5l5 7M7-6l5 7', 'M-15 7Q-14-8 0-9 14-8 15 7 11 9 9 5 5 0 0 0T-9 5Q-11 9-15 7zM-9-6l4 7M9-6l-4 7', 'M-12 8V-2Q-16-10-6-10H6Q16-10 12-2V8zM-5-4v6M3-4v6'];
  return <><path d="M0 0h180v390H0z" fill="#fbc9bd" /><g fill="none" stroke="#fff4ee" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">{n(11).map(q => n(5).map(i => place(i * 46 + (q % 2) * 23 - 8, q * 37 + 14, 0.8, -16 + ((i + q) % 3) * 9, <path d={doodles[(i + q * 2) % 3]} />)))}</g>
    <path d="M0 0H180V34H0z" fill="#fff6f1" />{n(10).map(i => <path key={i} d={`M${i * 18} 0h18v36a9 9 0 0 1-18 0z`} fill={i % 2 ? '#fff6f1' : '#c9506e'} />)}<path d={n(10).map(i => `M${i * 18} 30h18v6a9 9 0 0 1-18 0z`).join('')} fill="#5a1f34" opacity=".16" /><path d="M0 0H180V6H0z" fill="#8f2f4c" /><path d={`M0 6h180${n(10).map(i => `M${i * 18} 6v30a9 9 0 0 0 18 0V6`).join('')}`} fill="none" stroke={k} stroke-width="1.6" />
    {croissant(34, 82, 0.95, -18)}{bun(146, 78, 0.8, 14)}{croissant(98, 70, 0.7, 24)}{bun(12, 124, 0.6, -12)}{croissant(170, 118, 0.75, 40)}
    {baguette(52, 176, 1.1, -20)}{baguette(130, 172, 1.15, 19)}{baguette(80, 160, 1.2, -6)}{baguette(106, 168, 1.1, 8)}
    {bun(44, 218, 1.35, -8)}{bun(140, 220, 1.3, 10)}{croissant(92, 216, 1.5, 0)}
    <path d="M18 230H162L148 318H32z" fill="#a8683a" /><Clip id="b" d="M18 230H162L148 318H32z">{n(6).map(j => n(10).map(i => <path key={`${i}-${j}`} d={`M${10 + i * 18 + (j % 2) * 9} ${234 + j * 15}h15q3 6 0 12h-15q-3-6 0-12z`} fill={(i + j) % 2 ? '#d99b5a' : '#c4844a'} />))}</Clip><path d="M18 236H162L148 318H32z" fill="none" stroke={k} stroke-width="2" /><path d="M110 236H162L148 318H104z" fill="#7a3f2c" opacity=".28" /><path d="M12 224H168Q172 224 172 230T168 236H12Q8 236 8 230T12 224z" fill="#d99b5a" stroke={k} stroke-width="2" /><path d={n(17).map(i => `M${14 + i * 9.4} 236l6-12`).join('')} stroke={k} stroke-width="1.3" />
    <path d="M0 312H180V390H0z" fill="#fff6f1" /><path d={n(6).map(i => `M${i * 32 + 4} 312h16v78h-16z`).join('')} fill="#c9506e" opacity=".5" /><path d={n(3).map(j => `M0 ${320 + j * 28}h180v14H0z`).join('')} fill="#c9506e" opacity=".5" /><path d="M0 312H180" stroke={k} stroke-width="2" />
    {bun(28, 350, 1.2, -6)}{croissant(148, 356, 1.25, 12)}{baguette(88, 356, 0.75, 82)}<path d={n(22).map(i => { const x = (i * 47) % 180, y = 322 + (i * 29) % 62; return poly([[x, y], [x + 3, y - 1.6], [x + 4, y + 2]]); }).join('')} fill={deep} /></>;
}

function Fama() {
  // Fifteen minutes of fame: one flat red, and brush ink in black, white and a single grey. No dots, no shades of colour; the echoes are the red gone darker.
  const r = chance(77), k = '#121012', w = '#fbf8f5', g = '#a9a4a4', x = 104, y = 176;
  const camera = (u: number, v: number, s: number, tilt: number) => place(u, v, s, tilt, <><path d={poly(n(16).map(i => on(17, -20, i % 2 ? 8 : 20, i * Math.PI / 8)))} fill={w} stroke={k} stroke-width="1.8" /><path d="M-24-12H-12L-8-19H8L12-12H24V16H-24z" fill={k} stroke={w} stroke-width="2.6" stroke-linejoin="round" /><path d="M-24-4H24V4H-24z" fill={g} /><circle r="12" cy="2" fill={w} stroke={k} stroke-width="3" /><circle r="7" cy="2" fill={k} /><path d="M-4-1a5 5 0 0 1 4-4" fill="none" stroke={w} stroke-width="2" stroke-linecap="round" /></>);
  const crown = (u: number, v: number, s: number, tilt: number) => place(u, v, s, tilt, <><path d="M-20 12L-24-12-11-2 0-18 11-2 24-12 20 12z" fill={w} stroke={k} stroke-width="3" stroke-linejoin="round" /><path d="M0-18L11-2 24-12 20 12H4z" fill={g} /><path d="M-19 6H19" stroke={k} stroke-width="3" /></>);
  const star = (u: number, v: number, s: number, tilt: number, c: string) => place(u, v, s, tilt, <path d={poly(n(10).map(i => on(0, 0, i % 2 ? 4.4 : 10, i * Math.PI / 5 - Math.PI / 2)))} fill={c} stroke={c === k ? w : k} stroke-width="1.8" stroke-linejoin="round" />);
  const torn = (y0: number, down: number, seed: number) => { const q = chance(seed); return n(16).map((i): P => [i * 12, y0 + down * (q() - 0.5) * 12]); };
  const top = torn(34, 1, 3), low = torn(336, 1, 8);
  return <><path d="M0 0h180v390H0z" fill="#ee2f2a" />
    {[[62, -118, '#c4201e'], [31, -59, '#d62826'], [-31, 59, '#d62826'], [-62, 118, '#c4201e']].map(([u, v, c]) => <path key={v} transform={`translate(${76 + (u as number)} ${206 + (v as number)}) rotate(-28) scale(1.5)`} d="M-34-12H-14L36-38Q50 0 36 38L4 13 8 38H-6L-12 12H-34Q-42 0-34-12z" fill={c as string} />)}
    <path d={n(34).map(i => { const a = -2.2 + i * 0.075 + (r() - 0.5) * 0.05, q = 62 + r() * 26, l = 40 + r() * 150; return poly([on(x, y, q, a - 0.012), on(x, y, q + l, a), on(x, y, q, a + 0.012 + r() * 0.012)]); }).join('')} fill={k} /><path d={n(16).map(i => { const a = -2.1 + i * 0.15 + (r() - 0.5) * 0.08, q = 70 + r() * 30, l = 60 + r() * 120; return poly([on(x, y, q, a - 0.014), on(x, y, q + l, a), on(x, y, q, a + 0.02)]); }).join('')} fill={w} />
    <g transform="translate(76 206) rotate(-28) scale(1.5)"><path d="M-12 10L-6 38H8L4 9z" fill={g} stroke={k} stroke-width="3" stroke-linejoin="round" /><path d="M-34-12H-14V12H-34Q-42 0-34-12z" fill={k} stroke={w} stroke-width="2.4" /><path d="M-14-13L36-38V38L-14 13z" fill={w} stroke={k} stroke-width="3.4" stroke-linejoin="round" /><path d="M-14 3L36 12V38L-14 13z" fill={g} /><path d="M-4-14L30-31M-4-9L20-18" stroke={k} stroke-width="1.8" stroke-linecap="round" /><path d="M36-41Q50 0 36 41 26 0 36-41z" fill={k} stroke={w} stroke-width="2.4" /><path d="M37-30Q44 0 37 30 32 0 37-30z" fill="#ee2f2a" /></g>
    {crown(48, 92, 1.1, -14)}{camera(146, 292, 1.15, 10)}{camera(34, 304, 1.25, -9)}{camera(28, 146, 0.75, -20)}{star(92, 62, 1.1, 10, w)}{star(16, 210, 1, -12, k)}{star(164, 236, 1.1, 16, w)}{star(92, 296, 1.2, -8, k)}{star(150, 70, 0.8, 20, k)}{star(18, 58, 0.8, 0, w)}
    <path d={`M0 0H180V${f(top[15]![1])}${[...top].reverse().map(p => `L${p.map(f).join(' ')}`).join('')}z`} fill={w} /><path d={`M0 0H180V20L0 26z`} fill={k} /><path d={`M0 390V${f(low[0]![1])}${low.map(p => `L${p.map(f).join(' ')}`).join('')}V390z`} fill={w} /><path d="M0 390V362L180 354V390z" fill={k} /><path d={n(9).map(i => `M${i * 22 - 4} 390l10-32h9l-10 32z`).join('')} fill="#ee2f2a" />{n(5).map(i => star(18 + i * 36, 346, 0.6, i * 14, k))}</>;
}

function Bosco() {
  // A long night in the woods, like a shadow theatre: a flat paper moon, ragged silhouettes, a layer of mist between one and the next.
  const r = chance(93), mx = 98, my = 128, R = 56;
  const fir = (x: number, y: number, h: number, w: number) => { const tiers = Math.max(4, Math.round(h / 13)), left: P[] = [], right: P[] = []; for (const i of n(tiers)) { const t = (i + 1) / tiers, s = w * t * (0.85 + r() * 0.3), v = y - h + h * t; left.push([x - s, v + 2 + r() * 3], [x - s * 0.45, v - 1]); right.push([x + s * (0.85 + r() * 0.3), v + 2 + r() * 3], [x + s * 0.45, v - 1]); } return poly([[x, y - h - 6], ...left, [x - 2, y + 4], [x + 2, y + 4], ...right.reverse()]); };
  const row = (y: number, h: number, w: number, gap: number, clear = 0) => { let d = ''; for (let x = -6 + r() * gap; x < TW + 10; x += gap * (0.7 + r() * 0.6)) d += fir(x, y + (r() - 0.5) * 8, h * (0.72 + r() * 0.5) * (Math.abs(x - 90) < clear ? 0.55 : 1), w * (0.8 + r() * 0.4)); return d; };
  const bat = 'M0 0L-3-5-5-1Q-12-9-22-6-16-3-15 3-10 0-7 5-3 2 0 8 3 2 7 5 10 0 15 3 16-3 22-6 12-9 5-1L3-5z';
  const house = (x: number, y: number, w: number, h: number, roof: string) => <g key={x}><path d={`M${x} ${y}h${w}v${h}h${-w}z`} fill="#1c1210" /><path d={poly([[x - 5, y + 2], [x + w * 0.3, y - w * 0.55], [x + w * 0.7, y - w * 0.55], [x + w + 5, y + 2]])} fill={roof} /><path d={`M${f(x + w * 0.62)} ${f(y - w * 0.8)}h6v${f(w * 0.5)}h-6z`} fill="#1c1210" /><path d={`M${f(x + w * 0.18)} ${y + 9}h8v10h-8zM${f(x + w * 0.58)} ${y + 9}h8v10h-8z`} fill="#ff9a3c" /><path d={`M${f(x + w * 0.18 + 4)} ${y + 9}v10M${f(x + w * 0.58 + 4)} ${y + 9}v10`} stroke="#1c1210" stroke-width="1.4" /></g>;
  const mist = (y: number, h: number, c: string) => n(9).map(i => <path key={`${y}-${i}`} d={`M0 ${f(y + i * h / 9)}h180V${y + h}H0z`} fill={c} opacity=".13" />);
  return <><path d="M0 0h180v390H0z" fill="#080f14" />{n(16).map(i => <path key={i} d={`M0 ${i * 17}h180v140H0z`} fill="#2f5a66" opacity=".07" />)}
    <path d={n(60).map(() => spark(r() * TW, r() * 170, 0.5 + r() * 1.1)).join('')} fill="#f4dcae" /><circle cx={mx} cy={my} r={R + 9} fill="#f4cb88" opacity=".16" /><circle cx={mx} cy={my} r={R + 3} fill="#f4cb88" opacity=".22" /><circle cx={mx} cy={my} r={R} fill="#fbd9a0" /><path d={`M${mx - R} ${my}a${R} ${R} 0 0 0 ${2 * R} 0 ${R} ${R * 0.86} 0 0 1 ${-2 * R} 0z`} fill="#f0c07e" /><path d={ring(80, 112, 9) + ring(120, 142, 12) + ring(94, 160, 6) + ring(116, 100, 5)} fill="#f3cb8d" />
    <path d="M-10 92Q30 84 62 92T140 88Q120 98 76 98T-10 100zM70 156Q120 148 190 158V164Q130 158 70 160z" fill="#11222a" />
    {place(60, 118, 0.8, -8, <path d={bat} fill="#0a0f13" />)}{place(116, 98, 1.05, 10, <path d={bat} fill="#0a0f13" />)}{place(140, 136, 0.6, -4, <path d={bat} fill="#0a0f13" />)}{place(30, 58, 0.6, 14, <path d={bat} fill="#2b5560" />)}{place(152, 40, 0.7, -12, <path d={bat} fill="#2b5560" />)}
    <path d={row(244, 62, 10, 11)} fill="#2a5762" /><path d="M0 240H180V300H0z" fill="#2a5762" />{mist(196, 60, '#5d929c')}<path d={row(268, 88, 14, 16, 22)} fill="#183841" /><path d="M0 262H180V310H0z" fill="#183841" />
    {mist(226, 70, '#5d929c')}<path d="M10 296Q60 278 120 284T186 300V324H0z" fill="#3f9488" /><path d="M66 290h52M54 298h70M72 306h40M84 313h24" stroke="#fbdfa6" stroke-width="2.4" stroke-linecap="round" /><path d="M0 306Q50 312 84 322T180 316V390H0z" fill="#0c161c" />
    <path d={fir(6, 352, 190, 30) + fir(174, 350, 206, 30) + fir(30, 356, 104, 20) + fir(152, 356, 92, 18)} fill="#070c10" />
    {house(44, 352, 34, 40, '#7a3416')}{house(96, 346, 40, 46, '#9c431a')}{house(8, 368, 30, 30, '#5a2812')}{house(144, 366, 30, 30, '#6a2e14')}<path d={n(34).map(() => { const u = 20 + r() * 140, v = 250 + r() * 100, s = 0.7 + r() * 1.5; return poly([[u, v - s], [u + s, v], [u, v + s], [u - s, v]]); }).join('')} fill="#ff9a3c" /></>;
}

const SCENES = {classico: Classico, bizantino: Bizantino, gotico: Gotico, rinascimento: Rinascimento, barocco: Barocco, neoclassico: Neoclassico,
  impressionismo: Impressionismo, liberty: Liberty, futurismo: Futurismo, astratto: Astratto, deco: Deco, bauhaus: Bauhaus, surrealismo: Surrealismo, pop: Pop,
  africana: Africana, bozzetto: Bozzetto,
  straordinari: Straordinari, pista: Pista, celeste: Celeste, spartito: Spartito, palco: Palco, interferenza: Interferenza,
  diretta: Diretta, piccioni: Piccioni, silicio: Silicio, panetteria: Panetteria, fama: Fama, bosco: Bosco};
export type ArtId = keyof typeof SCENES;
/** Drawn upright, TW x TH; the others are W x H. */
const TALL: ReadonlySet<ArtId> = new Set<ArtId>(['straordinari', 'pista', 'celeste', 'spartito', 'palco', 'interferenza', 'diretta', 'piccioni', 'silicio', 'panetteria', 'fama', 'bosco']);

/** Repeated ornament under the status bar: [unit width, ground, drawing], 16 units tall. */
const FRIEZES: Record<ArtId, [number, string, ComponentChildren]> = {
  classico: [20, '#c8693c', <path d="M0 14V3h16v9H7V7h4" fill="none" stroke="#17100c" stroke-width="2.4" />],
  bizantino: [16, '#6b4a17', <><path d="M.7.7h6.6v6.6H.7zM8.7 8.7h6.6v6.6H8.7z" fill="#d9ab3c" /><path d="M8.7.7h6.6v6.6H8.7z" fill="#1c6e86" /><path d="M.7 8.7h6.6v6.6H.7z" fill="#a8322d" /></>],
  gotico: [18, '#22263c', <><path d="M1 16V9Q1 3 9 0q8 3 8 9v7z" fill="#2f5fc4" stroke="#8b90a8" stroke-width="2" /><circle cx="9" cy="8" r="2.6" fill="#e8c25a" /></>],
  rinascimento: [22, '#a5542f', <><path d="M1 16V9a10 8 0 0 1 20 0v7z" fill="#a9cbdc" /><path d="M0 0h22v1.5H0z" fill="#d9b98a" /></>],
  barocco: [32, '#2a0f13', <path d="M0 8C6-2 16 0 16 8s10 10 16 0M10 8a2.5 2.5 0 1 1 3 2M22 8a2.5 2.5 0 1 0-3-2" fill="none" stroke="#d6a545" stroke-width="2.2" />],
  neoclassico: [16, '#a9bfd2', <><path d="M0 0h16v3H0zM0 13h16v3H0z" fill="#fff" /><path d="M2 4h8v8H2z" fill="#fff" /><path d="M4 4v8M7 4v8" stroke="#a9bfd2" stroke-width="1.4" /></>],
  impressionismo: [36, '#7fa6cc', <g stroke-width="4" stroke-linecap="round"><path d="M3 4h10M22 12h9" stroke="#f3d9c4" /><path d="M18 5h12M2 12h8" stroke="#8a86c4" /><path d="M14 10h6" stroke="#c4577e" /></g>],
  liberty: [40, '#dfe2c4', <><path d="M0 8q10-12 20 0t20 0" fill="none" stroke="#476031" stroke-width="2.4" /><path d="M10 9q-5-5 0-9 5 4 0 9M30 7q-5 5 0 9 5-4 0-9" fill="#cf7189" /></>],
  futurismo: [30, '#262a3b', <><path d="M0 16L10 0h7L7 16z" fill="#f0692e" /><path d="M10 16L20 0h4L14 16z" fill="#f7b03c" /><path d="M20 16L30 0h-3L17 16z" fill="#2f7fc0" /></>],
  astratto: [44, '#efe3c8', <><path d="M0 0h14v16H0z" fill="#56728a" /><path d="M14 0h6v16h-6z" fill="#d0711f" /><circle cx="32" cy="8" r="6" fill="#c4561a" /><circle cx="32" cy="8" r="2.5" fill="#1d1d1b" /><path d="M20 0v16M44 0v16" stroke="#1d1d1b" stroke-width="2" /></>],
  deco: [24, '#0d1413', <g fill="none" stroke="#cfa957" stroke-width="1.6"><path d="M1 16a11 12 0 0 1 22 0M5 16a7 8 0 0 1 14 0M9 16a3 4 0 0 1 6 0M12 0v4" /></g>],
  bauhaus: [48, '#141414', <><path d="M1 0h3v16H1zM6 0h3v16H6z" fill="#d8351f" /><path d="M12 1h12v3H12zM12 6h12v3H12zM12 11h12v3H12z" fill="#f0bf1f" /><path d="M26 0h2v16h-2zM30 0h2v16h-2zM34 0h2v16h-2z" fill="#2a62c0" /><path d="M38 3h9v4h-9zM38 10h9v4h-9z" fill="#f1eee6" /></>],
  surrealismo: [60, '#2f6a80', <><path d="M0 11h60v5H0z" fill="#dcae6b" /><path d="M14 0v3M44 0v2" stroke="#f6ecd8" /><circle cx="14" cy="6" r="3.6" fill="#f6ecd8" /><path d="M36 5q8-5 16 0 1 9-4 7-2-5-7 0-6 1-5-7z" fill="#a8322d" /></>],
  africana: [72, '#16110f', <><path d="M0 0h36v5H0z" fill="#f04b2b" /><path d="M36 0h36v5H36z" fill="#f9bd17" /><path d="M2 0h4v5H2zM12 0h4v5h-4zM22 0h4v5h-4z" fill="#fbf6ea" /><path d="M40 0v5M46 0v5M52 0v5M58 0v5M64 0v5M70 0v5" stroke="#16110f" stroke-width="2" /><path d="M2 15l4-7 4 7zM13 15l4-7 4 7z" fill="none" stroke="#fbf6ea" stroke-width="1.8" /><path d="M25 7h15v9H25z" fill="#1f5a96" /><path d="M28 7v9M32 7v9M36 7v9" stroke="#16110f" stroke-width="1.6" /><circle cx="47" cy="11.5" r="3" fill="none" stroke="#fbf6ea" stroke-width="1.7" /><circle cx="56" cy="11.5" r="3" fill="none" stroke="#fbf6ea" stroke-width="1.7" /><path d="M62 7h9v9h-9z" fill="#1f8f6a" /><path d="M62 7l9 9M71 7l-9 9" stroke="#16110f" stroke-width="1.4" /></>],
  bozzetto: [90, '#fbfafa', <><path d={n(12).map(i => `M${2 + i * 1.8} ${i % 3}v${13 - (i * 5) % 6}`).join('')} stroke="#c4c1be" stroke-width="1.7" /><path d="M30 13Q38 1 62 5q12 2 18 7-20-5-32-3T30 13z" fill="#b63d1a" /><path d="M34 14Q42 7 58 9t22 3q-14 4-24 3t-22-1z" fill="#3a1d1c" /><path d="M0 10q12-9 24-2t22-1 20 1 24 2M0 9q10-6 24 0t24-2 18 2 24 0M28 14Q38 0 64 5" fill="none" stroke="#1d181b" stroke-width=".7" /></>],
  diretta: [44, '#ee5064', <><circle cx="0" cy="0" r="4" fill="#4a55e0" /><circle cx="22" cy="0" r="4" fill="#4a55e0" /><circle cx="44" cy="0" r="4" fill="#4a55e0" /><circle cx="11" cy="15" r="4" fill="#4a55e0" /><circle cx="33" cy="15" r="4" fill="#4a55e0" /><path d={HEART} transform="translate(11 6) scale(.5)" fill="#ffe14a" /><path d={HEART} transform="translate(33 6) scale(.5)" fill="#fff6fb" /></>],
  piccioni: [48, '#a5cdef', <><path d="M0 13Q12 10 24 13t24 0" fill="none" stroke="#4a3a34" stroke-width="2.4" /><path d="M5 11l5-6 4-3 3 2-1 5-4 2zM34 11l-4-5-3-2-3 2 1 4 3 1z" fill="#46586a" /><path d="M40 1q5 3 3 8-5-2-3-8z" fill="#d8402f" /></>],
  silicio: [48, '#1f1a40', <><path d="M0 8h12l3-5 4 10 4-8 2 3h23" fill="none" stroke="#ff7a80" stroke-width="2" stroke-linejoin="round" /><circle cx="39" cy="8" r="4.6" fill="#b01f34" /><path d="M37 8q1-3 4-1 0 4-3 3" fill="none" stroke="#ffb3b6" stroke-width="1.2" /></>],
  panetteria: [24, '#fff6f1', <><path d="M0 0h12v9a6 6 0 0 1-12 0z" fill="#c9506e" /><path d="M12 0h12v9a6 6 0 0 1-12 0z" fill="#f8c4ba" /></>],
  fama: [40, '#ee2f2a', <><path d="M0 16L8 0h8L8 16z" fill="#121012" /><path d="M20 16L28 0h8l-8 16z" fill="#fbf8f5" /></>],
  bosco: [44, '#21424c', <><path d="M0 16l5-12 5 12zM8 16l6-15 6 15zM18 16l4-9 4 9zM24 16l6-14 6 14zM34 16l5-10 5 10z" fill="#070c10" /><circle cx="22" cy="4" r="2.6" fill="#fbdfa6" /></>],
  pop: [16, '#ffd400', <><circle cx="4" cy="4" r="3" fill="#d81e6a" /><circle cx="12" cy="12" r="3" fill="#d81e6a" /></>],
  straordinari: [56, '#eec570', <><path d="M28 0h28v16H28z" fill="#1b2c4e" /><path d="M4 3h18v11H4z" fill="#b8325c" stroke="#fffaf0" stroke-width="2" /><path d="M4 3l9 7 9-7" fill="none" stroke="#fffaf0" stroke-width="1.6" /><path d="M43 1l-6 3-2 5 3 5 6 1-3-4-1-5z" fill="#f6e6bd" /><path d="M50 4l1.2 2.5-1.2 2.5-1.2-2.5z" fill="#f3d083" /></>],
  pista: [48, '#1c161c', <><path d="M0 0h12L6 16z" fill="#f2e02c" /><path d="M12 0h12l-6 16z" fill="#f28a22" /><path d="M24 0h12l-6 16z" fill="#e82bc4" /><path d="M36 0h12l-6 16z" fill="#62d13a" /></>],
  celeste: [44, '#0f0d14', <><path d="M0 16V11l6-2 7 2 8-3 7 2 8-2 8 3v5z" fill="#f0e09a" /><path d="M8 2l1 2-1 2-1-2zM30 1l1.5 3-1.5 3-1.5-3z" fill="#fbf3cf" /><path d="M18 2l4 1-1 3-4-1zM39 3l3-1 1 3-3 1z" fill="#cf9a4c" /></>],
  spartito: [48, '#0e2f36', <><path d="M0 5.500h48M0 10.500h48" stroke="#2f6a72" stroke-width=".8" /><path d="M1 11h13v4H1zM30 6h10v4H30z" fill="#35b5ac" /><path d="M16 1h12v4H16z" fill="#f2894e" /><path d="M42 11h5v4h-5z" fill="#b9f0e6" /></>],
  palco: [40, '#12123a', <g stroke-width="2.6" stroke-linecap="round"><path d="M4 14l2-10M28 14l-1-9" stroke="#4fd6d0" /><path d="M12 14l-2-8" stroke="#f5d04a" /><path d="M20 14l2-11" stroke="#f06a9b" /><path d="M36 14l1-8" stroke="#f58a3c" /></g>],
  interferenza: [42, '#1a1420', <><path d="M0 2h12v4H0zM24 10h16v4H24z" fill="#e23d63" /><path d="M10 6h14v4H10z" fill="#f4eef2" /><path d="M26 2h12v4H26zM2 10h10v4H2z" fill="#3fc3cf" /></>],
};

/** The markup of a drawing: packs carry it as text, and the app only ever shows it as an image. */
function markup(node: unknown): string {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (Array.isArray(node)) return node.map(markup).join('');
  if (typeof node !== 'object') return String(node).replace(/[&<>]/g, c => `&#${c.charCodeAt(0)};`);
  const {type, props} = node as VNode<Record<string, unknown>>;
  if (typeof type === 'function') return markup((type as (p: unknown) => unknown)(props));
  const attrs = Object.entries(props).filter(([k, v]) => k !== 'children' && v !== undefined && v !== null && v !== false)
    .map(([k, v]) => ` ${k}="${String(v).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`)}"`).join('');
  const inner = markup(props.children);
  return inner ? `<${type}${attrs}>${inner}</${type}>` : `<${type}${attrs}/>`;
}
export function drawing(id: ArtId): {scene: string; frieze: string} {
  const [w, ground, unit] = FRIEZES[id];
  const svg = (width: number, height: number, body: unknown) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${markup(body)}</svg>`;
  const [sw, sh] = TALL.has(id) ? [TW, TH] : [W, H];
  return {scene: svg(sw, sh, SCENES[id]()), frieze: svg(w, 16, [<rect width={w} height="16" fill={ground} />, unit])};
}
