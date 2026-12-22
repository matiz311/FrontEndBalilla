import type {ComponentChildren, JSX} from 'preact';
import {useId} from 'preact/hooks';
import type {ArtId} from '../lib/theme-art';

// Drawings of the art themes (ADR 0021). Flat colours, no pictures to download, and one subject for all: the table-football
// man, seen by each movement. Original drawings from the traits of a movement, never after an existing work.
const W = 360, H = 130;
const n = (count: number) => Array.from({length: count}, (_, i) => i);

/** The table-football man, feet at (x, y), `s` times 40 units tall. */
function Man({x, y, s = 1, body, skin = body, line, w = 1}: {x: number; y: number; s?: number; body: string; skin?: string; line?: string; w?: number}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} stroke={line} stroke-width={line ? w / s : undefined} stroke-linejoin="round">
      <circle cy="-34" r="6" fill={skin} /><path d="M-10-27h20l3 5v11h-26v-11z" fill={body} /><path d="M-6-11h12v7l3 4H-9l3-4z" fill={skin} />
    </g>
  );
}
const Rod = ({y, c, w = 3}: {y: number; c: string; w?: number}) => <path d={`M0 ${y}h${W}`} stroke={c} stroke-width={w} />;
const Bg = ({c}: {c: string}) => <rect width={W} height={H} fill={c} />;

function Classico() {
  const k = '#17100c';
  return <><Bg c="#c8693c" />
    <Rod y={57} c={k} w={4} />
    {[70, 180, 290].map(x => <g key={x}><Man x={x} y={88} s={1.6} body={k} /><path d={`M${x - 12} 58h24M${x - 13} 64h26`} stroke="#c8693c" stroke-width="1.5" /></g>)}
    {[125, 235].map(x => <path key={x} d={`M${x - 6} 38h12v5h-3v6q14 6 11 20-2 10-9 14v5h-10v-5q-7-4-9-14-3-14 11-20v-6h-3zM${x - 4} 47q-14 1-11 14M${x + 4} 47q14 1 11 14`} fill={k} stroke={k} stroke-width="2" />)}
    <path d="M0 92h360" stroke={k} stroke-width="3" />
    {n(15).map(i => <path key={i} d={`M${i * 24} 122V100h20v16H${i * 24 + 9}v-8h5`} fill="none" stroke={k} stroke-width="3.2" />)}
    <path d="M0 124h360M0 8h360M0 14h360" stroke={k} stroke-width="3" /></>;
}

function Bizantino() {
  // Tesserae on a grid; each figure is a small pixel map.
  const map = ['..sss..', '..sss..', '.ttttt.', 'ttttttt', 'ttgggtt', '.ttttt.', '..sss..', '..sss..'], c = 10;
  const gold = ['#d9ab3c', '#c99a2c', '#e6bf5a', '#d3a233'], col: Record<string, string> = {s: '#e9c9a0', g: '#f8f1dc'};
  const at = (gx: number, gy: number) => { for (const [i, x0] of [4, 15, 26].entries()) { const ch = map[gy - 3]?.[gx - x0]; if (ch && ch !== '.') return ch === 't' ? ['#1c6e86', '#a8322d', '#1c6e86'][i]! : col[ch]!; }
    return gy === 6 ? '#7a4a1e' : gy === 0 || gy === 12 ? (gx % 2 ? '#a8322d' : '#1c6e86') : gold[(gx * 7 + gy * 5 + (gx * gy) % 3) % 4]!; };
  return <><Bg c="#6b4a17" />{n(13).map(gy => n(36).map(gx => <rect key={`${gx}-${gy}`} x={gx * c + 0.6} y={gy * c + 0.6} width={c - 1.2} height={c - 1.2} fill={at(gx, gy)} />))}</>;
}

function Gotico() {
  const glass = ['#2f5fc4', '#b8322f', '#d99a26', '#2c8a6a', '#6a3fa8'];
  return <><Bg c="#3a3e52" />
    {n(5).map(i => { const x = i * 72 + 36, a = glass[i]!, b = glass[(i + 2) % 5]!, d = `M${x - 28} 124V62q0-34 28-54 28 20 28 54v62z`; return (
      <g key={i} stroke="#14161f" stroke-width="2.5">
        <path d={d} fill={a} />
        <path d={`M${x - 28} 62h56l-28 31zM${x - 28} 124l28-31 28 31z`} fill={b} />
        <circle cx={x} cy="42" r="13" fill="#e8c25a" />
        {n(6).map(k => <path key={k} d={`M${x} 42l${(13 * Math.cos(k * Math.PI / 3)).toFixed(1)} ${(13 * Math.sin(k * Math.PI / 3)).toFixed(1)}`} />)}
        {i % 2 === 0 && <Man x={x} y={120} s={1.15} body={glass[(i + 1) % 5]!} skin="#f1d9b8" line="#14161f" w={2.5} />}
        <path d={d} fill="none" stroke="#8b90a8" stroke-width="5" />
      </g>); })}</>;
}

function Rinascimento() {
  // One vanishing point, at the centre of the arcade.
  const vx = 180, vy = 62;
  return <><Bg c="#a9cbdc" />
    <path d="M0 78q60-22 120-8t120-4 120 6v58H0z" fill="#8aa37a" />
    <path d={`M0 130L${vx} ${vy}L360 130z`} fill="#e6d3ae" />
    {n(9).map(i => <path key={i} d={`M${i * 45} 130L${vx} ${vy}`} stroke="#a5542f" stroke-width="1.5" />)}
    {[74, 81, 92, 108].map(y => { const h = (y - vy) / 68 * 180; return <path key={y} d={`M${vx - h} ${y}h${2 * h}`} stroke="#a5542f" stroke-width="1.5" />; })}
    {[[0, 1], [62, 0.66], [104, 0.43]].flatMap(([x, s]) => [1, -1].map(side => (
      <g key={`${x}${side}`} transform={side === 1 ? `translate(${x} ${vy}) scale(${s})` : `translate(${360 - x!} ${vy}) scale(${-s!} ${s})`}>
        <path d="M0-66h62V68H50V-10a21 24 0 0 0-42 0V68H0z" fill={side === 1 ? '#d9b98a' : '#c9a574'} /><path d="M0-66h64v8H0z" fill="#a5542f" />
      </g>)))}
    <Man x={180} y={120} s={1.3} body="#a83a2a" skin="#e3b78c" line="#33231a" /></>;
}

function Barocco() {
  const g = '#d6a545', hi = '#f0cf86';
  const scroll = 'M0 0C30-34 78-30 80 0 81 20 56 26 50 10 47 0 60-4 64 4M0 0C24 30 60 34 72 24M24-17C14-34 30-46 40-34 46-26 36-20 32-26M40 22C34 40 52 46 58 34';
  return <><Bg c="#2a0f13" />
    {[1, -1].map(s => <g key={s} transform={`translate(${180 + s * 52} 66) scale(${s * 1.35} 1.35)`} fill="none" stroke-linecap="round">
      <path d={scroll} stroke={g} stroke-width="7" /><path d={scroll} stroke={hi} stroke-width="2" /><circle cx="86" cy="-26" r="4" fill={g} /><circle cx="90" cy="24" r="3" fill={hi} /></g>)}
    <ellipse cx="180" cy="66" rx="46" ry="54" fill="#6e1a22" stroke={g} stroke-width="7" /><ellipse cx="180" cy="66" rx="46" ry="54" fill="none" stroke={hi} stroke-width="1.5" />
    {n(18).map(i => <circle key={i} cx={(180 + 53 * Math.cos(i * Math.PI / 9)).toFixed(1)} cy={(66 + 61 * Math.sin(i * Math.PI / 9)).toFixed(1)} r="2.5" fill={hi} />)}
    <path d="M138 66h84" stroke={hi} stroke-width="4" /><Man x={180} y={102} s={1.7} body={g} skin="#f3dcb4" /></>;
}

function Neoclassico() {
  const m = '#ffffff', sh = '#c3ced9', gold = '#b08a3a';
  return <><Bg c="#a9bfd2" />
    <path d="M50 40L180 4l130 36z" fill={m} /><path d="M82 36l98-27 98 27z" fill={sh} />
    <path d="M44 40h272v10H44z" fill={m} /><path d="M44 50h272v3H44z" fill={gold} />
    {n(6).map(i => { const x = 58 + i * 45; return <g key={i}><path d={`M${x - 3} 53h25v5h-25zM${x - 3} 110h25v6h-25z`} fill={m} /><path d={`M${x} 58h19v52h-19z`} fill={m} />{[4, 9, 14].map(d => <path key={d} d={`M${x + d} 58v52`} stroke={sh} stroke-width="2" />)}</g>; })}
    <path d="M34 116h292v7H34zM22 123h316v7H22z" fill={m} /><path d="M34 122h292" stroke={sh} stroke-width="2" />
    <circle cx="180" cy="26" r="7" fill={gold} />
    {[1, -1].map(s => <g key={s} transform={`translate(${180 + s * 11} 26) scale(${s} 1)`} fill={gold}>{n(5).map(i => <ellipse key={i} cx={4 + i * 8} cy={i % 2 ? 3 : -1} rx="4" ry="2" />)}</g>)}
    {[18, 342].map(x => <Man key={x} x={x} y={123} s={1.1} body={m} line={sh} w={1.5} />)}</>;
}

function Impressionismo() {
  // Short horizontal touches; sky, far bank, water with the light broken in it. Fixed arithmetic instead of chance.
  const band = (y: number) => (y < 40 ? ['#a9c4e4', '#c7d8ee', '#f3d9c4', '#b7b4dd'] : y < 58 ? ['#6f9a78', '#4f7f6c', '#8fb07a', '#5a6fa0'] : ['#5f86b8', '#7fa6cc', '#8a86c4', '#4d70a6']);
  return <><Bg c="#9db8d8" />
    {n(22).map(r => n(20).map(i => { const y = r * 6 + 2, c = band(y), k = (r * 13 + i * 7 + (r * i) % 5); return <path key={`${r}-${i}`} d={`M${i * 19 - 6 + (k % 9)} ${y + (k % 4)}q9-${2 + k % 3} ${17 + k % 6} 0`} stroke={c[k % 4]} stroke-width="5" stroke-linecap="round" fill="none" />; }))}
    <circle cx="262" cy="27" r="11" fill="#f6a65b" />
    {n(9).map(i => <path key={i} d={`M${262 - 12 + (i * 5) % 9 - i} ${62 + i * 7}h${16 + (i * 7) % 12}`} stroke={i % 2 ? '#f6a65b' : '#f9cfa0'} stroke-width="4" stroke-linecap="round" />)}
    {[72, 112, 152].map((x, j) => <g key={x} stroke-linecap="round" stroke-width="6" fill="none"><path d={`M${x - 7} 62q7-3 14 0M${x - 8} 69q8-3 16 0M${x - 7} 76q7 2 14 0`} stroke={['#c4577e', '#f1e3d3', '#c4577e'][j]} /><path d={`M${x - 1} 53h2`} stroke="#e9bf9a" stroke-width="10" /><path d={`M${x - 3} 84h6M${x - 4} 90h8`} stroke="#e9bf9a" /></g>)}
    <path d="M44 65q68-4 138 0" stroke="#3d4f86" stroke-width="3" fill="none" stroke-linecap="round" /></>;
}

function Liberty() {
  const st = '#476031', stem = 'M0 130C10 80 70 100 62 58 56 26 18 34 26 58 32 74 52 64 46 52M62 58C70 20 112 22 116 50 119 74 90 78 92 58';
  const Flower = ({x, y, s = 1}: {x: number; y: number; s?: number}) => <g transform={`translate(${x} ${y}) scale(${s})`} stroke="#7d2f49" stroke-width="1.5">
    {[-60, -30, 0, 30, 60].map(a => <path key={a} d="M0 0C-9-10-7-24 0-30 7-24 9-10 0 0z" fill={a === 0 ? '#e7a3b4' : '#cf7189'} transform={`rotate(${a})`} />)}<path d="M-7 2q7 8 14 0l-3-6h-8z" fill={st} stroke="none" /></g>;
  return <><Bg c="#dfe2c4" />
    <path d="M118 130V64a62 56 0 0 1 124 0v66z" fill="#f3e6bd" stroke={st} stroke-width="4" />
    {[1, -1].map(s => <g key={s} transform={s === 1 ? undefined : `translate(${W} 0) scale(-1 1)`}><path d={stem} fill="none" stroke={st} stroke-width="5" stroke-linecap="round" /><path d={stem} fill="none" stroke="#9db36d" stroke-width="1.5" stroke-linecap="round" />
      <Flower x={44} y={48} s={0.85} /><Flower x={95} y={54} s={0.8} /><path d="M14 104q22-22 34-6-14 16-34 6z" fill="#7d9a55" /></g>)}
    <path d="M122 84h116" stroke="#b08a3a" stroke-width="4" /><Man x={180} y={122} s={1.8} body="#4f7d74" skin="#eac7a2" line="#26331f" w={2} /></>;
}

function Futurismo() {
  const c = ['#f0692e', '#f7b03c', '#2f7fc0', '#c22f36', '#fdf4ea'];
  return <><Bg c="#262a3b" />
    {n(9).map(i => <path key={i} d={`M${-40 + i * 46} 130L${70 + i * 46} 0h${10 + (i * 11) % 20}L${10 + i * 46} 130z`} fill={c[i % 4]} opacity={i % 3 === 1 ? 1 : 0.55} />)}
    {n(6).map(i => <g key={i} opacity={0.25 + i * 0.15}><g transform={`translate(${70 + i * 30} 0) skewX(-14)`}><Man x={26} y={108} s={1.9} body={i === 5 ? '#fdf4ea' : c[i % 4]!} line="#14161f" w={1.5} /></g></g>)}
    {n(6).map(i => <circle key={i} cx={262 + i * 14} cy={98 - i * 9} r={7 + i * 0.8} fill={i === 5 ? '#fdf4ea' : 'none'} stroke="#fdf4ea" stroke-width="2" opacity={0.35 + i * 0.13} />)}
    <path d="M0 60h360" stroke="#fdf4ea" stroke-width="3" /></>;
}

function Astratto() {
  return <><Bg c="#efe3c8" />
    <path d="M0 0h54v130H0z" fill="#56728a" /><path d="M54 0h26v130H54zM300 0h60v48h-60z" fill="#d0711f" /><path d="M210 70h90v60h-90z" fill="#cbb892" /><path d="M300 48h60v82h-60z" fill="#56728a" />
    <g fill="none" stroke-width="13"><circle cx="146" cy="60" r="44" stroke="#c4561a" /><circle cx="146" cy="60" r="27" stroke="#1d1d1b" /></g><circle cx="146" cy="60" r="13" fill="#56728a" />
    <path d="M80 0v130M210 0v130M300 0v130M210 70h150M0 96h210" stroke="#1d1d1b" stroke-width="3.5" />
    <circle cx="255" cy="30" r="13" fill="#1d1d1b" /><path d="M233 44h44v13h-44z" fill="#c4561a" /><path d="M238 70h34v36l10 14h-54l10-14z" fill="#1d1d1b" /></>;
}

function Deco() {
  const g = '#cfa957', d = '#0d1413';
  const fan = (x: number, y: number, r: number) => <g key={`${x}-${y}`}>{[1, 0.76, 0.52, 0.28].map((k, i) => <path key={k} d={`M${x - r * k} ${y}a${r * k} ${r * k} 0 0 1 ${2 * r * k} 0z`} fill={i % 2 ? '#1f4a46' : d} stroke={g} stroke-width="2" />)}</g>;
  return <><Bg c="#17302e" />
    {n(19).map(i => { const a = Math.PI * i / 18; return i % 2 ? null : <path key={i} d={`M180 112L${(180 - 260 * Math.cos(a - 0.045)).toFixed(1)} ${(112 - 260 * Math.sin(a - 0.045)).toFixed(1)}L${(180 - 260 * Math.cos(a + 0.045)).toFixed(1)} ${(112 - 260 * Math.sin(a + 0.045)).toFixed(1)}z`} fill={g} />; })}
    <path d="M118 112a62 62 0 0 1 124 0z" fill={d} stroke={g} stroke-width="4" /><path d="M126 112a54 54 0 0 1 108 0z" fill="#1f4a46" stroke={g} stroke-width="1.5" />
    <Man x={180} y={110} s={1.25} body={g} skin="#f7f1e1" />
    {[30, 90, 270, 330].map(x => fan(x, 112, 30))}
    <path d="M0 112h360v18H0z" fill={d} /><path d="M0 114h360M0 119h360M0 127h360" stroke={g} stroke-width="1.8" /></>;
}

function Bauhaus() {
  return <><Bg c="#efeade" />
    <path d="M0 0h90v130H0z" fill="#1f4f9c" /><circle cx="90" cy="65" r="46" fill="#e8b71d" /><path d="M90 19a46 46 0 0 1 0 92z" fill="#1a1a1a" />
    <path d="M270 130l45-130 45 130z" fill="#c8321f" /><path d="M270 0h45v65h-45z" fill="#1a1a1a" />
    <path d="M0 78h360" stroke="#1a1a1a" stroke-width="4" />
    <circle cx="205" cy="26" r="16" fill="#c8321f" /><path d="M172 46h66v44h-66z" fill="#1f4f9c" /><path d="M172 46h33v44h-33z" fill="#e8b71d" /><path d="M205 90l24 34h-48z" fill="#1a1a1a" />
    {n(4).map(i => <path key={i} d={`M140 ${100 + i * 7}h24`} stroke="#1a1a1a" stroke-width="3" />)}</>;
}

function Surrealismo() {
  return <><Bg c="#2f6a80" />
    <path d="M0 0h360v28H0z" fill="#1f4c66" /><path d="M0 56h360v16H0z" fill="#e79a72" /><path d="M0 44h360v12H0z" fill="#8a8f93" />
    <path d="M0 72h360v58H0z" fill="#dcae6b" /><path d="M0 72l70-9 60 9zM250 72l70-13 40 6v7z" fill="#9a6a4c" />
    {/* A man as tall as a tower, on stilts, and the long shadow of something else. */}
    <path d="M96 112l120-10 34 6-34 6z" fill="#8f6136" /><path d="M86 74v38M96 74v38" stroke="#5a3a28" stroke-width="2" /><Man x={91} y={76} s={1.6} body="#a8322d" skin="#f0cfa4" />
    {/* A door open on the night, with no house around. */}
    <path d="M232 60h34v50h-34z" fill="#101d33" stroke="#f4e3c4" stroke-width="3" /><path d="M266 60l20-7v64l-20-7z" fill="#f4e3c4" /><circle cx="243" cy="72" r="1.5" fill="#fff" /><circle cx="256" cy="82" r="1.5" fill="#fff" /><circle cx="247" cy="93" r="1.5" fill="#fff" />
    <path d="M266 110l64 10-98-4v-6z" fill="#8f6136" />
    {/* The ball has become the moon; a goal hangs from a cloud. */}
    <circle cx="318" cy="28" r="17" fill="#f6ecd8" /><path d="M318 19l8 6-3 9h-10l-3-9z" fill="#2b3d4c" /><path d="M318 11v8M326 25l8-3M323 34l5 8M313 34l-5 8M310 25l-8-3" stroke="#2b3d4c" stroke-width="1.5" />
    <path d="M150 22q3-11 15-9 8-9 19-1 13-2 14 10z" fill="#f6ecd8" /><path d="M160 22v26h28V22" fill="none" stroke="#f6ecd8" stroke-width="2.5" /><path d="M167 24v24M174 24v24M181 24v24M160 32h28M160 40h28" stroke="#f6ecd8" stroke-width=".8" /></>;
}

function Pop() {
  const dots = useId();
  const cells = [['#ffd400', '#d81e6a', '#ffffff'], ['#18a0e0', '#ffd400', '#d81e6a'], ['#d81e6a', '#18a0e0', '#ffd400'], ['#29b36a', '#ffffff', '#d81e6a']] as const;
  return <><defs><pattern id={dots} width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="2.3" fill="#161616" opacity=".28" /></pattern></defs>
    {cells.map(([bg, body, skin], i) => <g key={i}><path d={`M${i * 90} 0h90v130h-90z`} fill={bg} /><path d={`M${i * 90} 0h90v${i % 2 ? 130 : 62}h-90z`} fill={`url(#${dots})`} />
      <path d={`M${i * 90} 66h90`} stroke="#161616" stroke-width="5" /><Man x={i * 90 + 45} y={118} s={2.5} body={body} skin={skin} line="#161616" w={3.5} /></g>)}
    <path d="M90 0v130M180 0v130M270 0v130" stroke="#161616" stroke-width="4" /></>;
}

const SCENES: Record<ArtId, () => JSX.Element> = {classico: Classico, bizantino: Bizantino, gotico: Gotico, rinascimento: Rinascimento, barocco: Barocco, neoclassico: Neoclassico,
  impressionismo: Impressionismo, liberty: Liberty, futurismo: Futurismo, astratto: Astratto, deco: Deco, bauhaus: Bauhaus, surrealismo: Surrealismo, pop: Pop};

export function ArtScene({id, class: cls = 'art-scene'}: {id: ArtId; class?: string}) {
  const Scene = SCENES[id];
  return <svg class={cls} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><Scene /></svg>;
}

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
  bauhaus: [48, '#efeade', <><path d="M0 0h16v16H0z" fill="#1f4f9c" /><circle cx="24" cy="8" r="8" fill="#e8b71d" /><path d="M32 16L40 0l8 16z" fill="#c8321f" /></>],
  surrealismo: [60, '#2f6a80', <><path d="M0 11h60v5H0z" fill="#dcae6b" /><circle cx="14" cy="6" r="4" fill="#f6ecd8" /><path d="M40 3h6v9h-6z" fill="#101d33" stroke="#f4e3c4" /><path d="M46 13l10 2H42z" fill="#8f6136" /></>],
  pop: [16, '#ffd400', <><circle cx="4" cy="4" r="3" fill="#d81e6a" /><circle cx="12" cy="12" r="3" fill="#d81e6a" /></>],
};
export function ArtFrieze({id}: {id: ArtId}) {
  const p = useId(), [w, ground, unit] = FRIEZES[id];
  return <svg class="art-frieze" height="16" aria-hidden="true" focusable="false"><defs><pattern id={p} width={w} height="16" patternUnits="userSpaceOnUse"><rect width={w} height="16" fill={ground} />{unit}</pattern></defs><rect width="100%" height="16" fill={`url(#${p})`} /></svg>;
}
