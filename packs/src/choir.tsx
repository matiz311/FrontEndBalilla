import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import type {ComponentChildren} from 'preact';

// ---- Coro sintetico (ADR 0025, 0026): the world of singing synthesizers. The pictures are not drawn here: each is rendered with the
// technique of its video by packs/render (npm run packs:render) and kept in packs/art. Here they are put in the wrapping the app knows.
export const TW = 180, TH = 390;
const IDS = ['straordinari', 'pista', 'celeste', 'spartito', 'palco', 'interferenza', 'diretta', 'piccioni', 'silicio', 'panetteria', 'fama', 'bosco'] as const;
export type ChoirId = typeof IDS[number];
const art = join(process.cwd(), 'packs', 'art'), colours = JSON.parse(readFileSync(join(art, 'colours.json'), 'utf8')) as Record<ChoirId, string[]>;
/** An SVG that holds one picture. The empty strokes before it declare its colours: the app reads them to keep the text readable over it. */
const picture = (id: ChoirId) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${TW} ${TH}" width="${TW}" height="${TH}">${colours[id].map(c => `<path d="M0 0" fill="${c}"/>`).join('')}<image width="${TW}" height="${TH}" preserveAspectRatio="none" href="data:image/webp;base64,${readFileSync(join(art, `${id}.webp`)).toString('base64')}"/></svg>`;
export const choirPictures = Object.fromEntries(IDS.map(id => [id, picture(id)])) as Record<ChoirId, string>;
const HEART = 'M0 9C-15-1-10-13 0-5 10-13 15-1 0 9z';
/** Repeated ornament under the status bar: [unit width, ground, drawing], 16 units tall. */
export const choirFriezes: Record<ChoirId, [number, string, ComponentChildren]> = {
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
