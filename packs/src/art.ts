// Themes after art movements (ADR 0021): palettes and drawings are our own, made from the traits of each movement. No
// existing work is reproduced. The drawings are in drawings.tsx.
import {tokensOf} from '../../src/lib/theme-seed';
import type {Theme} from '../../src/lib/theme';
import {drawing} from './drawings';


/** The part of each picture framed behind the page of a tall phone; the middle when absent. */
const focus: Partial<Record<Parameters<typeof drawing>[0], number>> = {classico: 18, bizantino: 22, rinascimento: 40, neoclassico: 33, impressionismo: 73, liberty: 35, futurismo: 72, deco: 26, pop: 20, barocco: 58};
const art = (id: Parameters<typeof drawing>[0], label: string, scheme: Theme['scheme'], s: Parameters<typeof tokensOf>[1]): Theme => ({id, label, scheme, art: {...drawing(id), ...(focus[id] !== undefined && {focus: focus[id]})}, tokens: tokensOf(scheme, s)});

export const ancient: Theme[] = [
  // Black figures on terracotta, meander.
  art('classico', 'Classico', 'dark', {ground: '#1b120d', felt: '#33201a', chalk: '#fbeadb', wood: '#d9733f', woodText: '#f0a37a', teamA: '#ef9a6c', teamB: '#e9dcc0'}),
  // Gold tesserae and deep teal.
  art('bizantino', 'Bizantino', 'dark', {ground: '#0a2230', felt: '#123a4a', chalk: '#f8f1dc', wood: '#d9ab3c', woodText: '#ecc967', teamA: '#e8bd52', teamB: '#f29a92'}),
  // Stained glass in stone tracery.
  art('gotico', 'Gotico', 'dark', {ground: '#121420', felt: '#22263c', chalk: '#eef0fa', wood: '#a9aec4', woodText: '#c9cde0', teamA: '#86aef5', teamB: '#f28a80'}),
  // Perspective, umber and clear sky.
  art('rinascimento', 'Rinascimento', 'light', {ground: '#f0e6d2', felt: '#fbf6ea', chalk: '#33231a', wood: '#a5542f', woodText: '#8b4323', teamA: '#2f6285', teamB: '#a04a28'}),
  // Gold scrolls in the dark.
  art('barocco', 'Barocco', 'dark', {ground: '#1a0b0d', felt: '#351419', chalk: '#fbeede', wood: '#d6a545', woodText: '#ecc67a', teamA: '#edc163', teamB: '#eb9a9a'}),
  // White marble, pale blue, a thread of gold.
  art('neoclassico', 'Neoclassico', 'light', {ground: '#e6ebf0', felt: '#fafbfc', chalk: '#1f2b38', wood: '#8a6d2f', woodText: '#6f5620', teamA: '#3a648c', teamB: '#7c5f22'}),
];

export const modern: Theme[] = [
  // Broken touches of light on water.
  art('impressionismo', 'Impressionismo', 'light', {ground: '#e4ecf3', felt: '#fafcfd', chalk: '#22304a', wood: '#5b6fae', woodText: '#485a96', teamA: '#4a62a8', teamB: '#a34a6e'}),
  // Whiplash lines, sage and old rose.
  art('liberty', 'Liberty', 'light', {ground: '#e9ead6', felt: '#f9f8ec', chalk: '#26331f', wood: '#5d7a43', woodText: '#476031', teamA: '#4a6b35', teamB: '#a04561'}),
  // Speed: wedges and repeated outlines.
  art('futurismo', 'Futurismo', 'dark', {ground: '#14161f', felt: '#262a3b', chalk: '#fdf4ea', wood: '#f0692e', woodText: '#ff9d6d', teamA: '#ff9a5e', teamB: '#7cc6f0'}),
  // Fans and sunbursts, black and gold.
  art('deco', 'Déco', 'dark', {ground: '#0d1413', felt: '#17302e', chalk: '#f7f1e1', wood: '#cfa957', woodText: '#e6c883', teamA: '#e3c06f', teamB: '#8ad0c2'}),
  // The loom: threads of primary colours on black (kept apart from Astratto, owner's request of 22/12/2026).
  art('bauhaus', 'Bauhaus', 'dark', {ground: '#141414', felt: '#262729', chalk: '#f5f3ec', wood: '#ee5a42', woodText: '#ff9382', teamA: '#f0c02a', teamB: '#8db4f5'}),
  // A dream plain at dusk.
  art('surrealismo', 'Surrealismo', 'dark', {ground: '#152a3d', felt: '#20415a', chalk: '#fdf0dd', wood: '#e8a95f', woodText: '#f4c68d', teamA: '#f3bb78', teamB: '#a8dbe0'}),
  // Dots, panels, loud colour.
  art('pop', 'Pop art', 'light', {ground: '#fff0a8', felt: '#ffffff', chalk: '#161616', wood: '#d81e6a', woodText: '#b51457', teamA: '#0a62b0', teamB: '#c8185f'}),
  // Contemporary African painting: red against yellow, thick black, tight bands of signs (owner's request of 22/12/2026).
  art('africana', 'Pittura africana', 'dark', {ground: '#17100e', felt: '#3a1c13', chalk: '#fdf6e6', wood: '#f7bf17', woodText: '#f9d25c', teamA: '#f9c838', teamB: '#ff8a62'}),
  // Concept artist's sheet: searching pencil, dry grey washes, cut planes of warm and navy paint (owner's request of 22/12/2026).
  art('bozzetto', 'Bozzetto', 'light', {ground: '#ebeae8', felt: '#ffffff', chalk: '#2a2523', wood: '#b8472a', woodText: '#983a20', teamA: '#2c4a66', teamB: '#a93d22'}),
  // From the owner's cubist poster: cream paper, black lines, slate and burnt orange (in the app until 0.5.2).
  {id: 'astratto', label: 'Astratto', scheme: 'light', art: {...drawing('astratto'), focus: 39}, tokens: {
    '--ground': '#efe3c8', '--felt': '#f8f0de', '--felt-alt': '#f4ead3', '--felt-deep': '#e7d8b8', '--line': '#cbb892', '--line-strong': '#1d1d1b',
    '--chalk': '#1d1d1b', '--muted': '#4a463e', '--wood': '#c4561a', '--wood-text': '#9a4212',
    '--team-a': '#4b667d', '--team-b': '#9f4e0e', '--team-a-text': '#3b5468', '--team-b-text': '#8f4510',
    '--up': '#2f5d3a', '--down': '#8f4510', '--error': '#8a1f0f', '--error-bg': '#f9ddd2', '--info-bg': '#e3e6e3', '--notice-bg': '#f6e6b8',
    '--focus': '#3b5468'}},
];

/** The world of singing synthesizers and of who makes music with them (ADR 0025, owner's request of 22/12/2026). Most take their mood
 *  from the colours of a music video, listed in the ADR: names and drawings are ours; no character, frame, title or logo. */
export const choir: Theme[] = [
  // Mustard day, navy night, magenta; stickers.
  art('straordinari', 'Straordinari', 'light', {ground: '#f5d590', felt: '#fffaf0', chalk: '#16233f', wood: '#b8325c', woodText: '#97234a', teamA: '#a3264f', teamB: '#2b4a80'}),
  // A dark club under acid lights.
  art('pista', 'Pista da ballo', 'dark', {ground: '#1c161c', felt: '#3f1a3a', chalk: '#fdf5fb', wood: '#f2e02c', woodText: '#f7ea6a', teamA: '#8fe05f', teamB: '#ff94e2'}),
  // Parchment and brown ink under black space.
  art('celeste', 'Burocrazia celeste', 'light', {ground: '#f5e9ae', felt: '#fffcec', chalk: '#2e1a14', wood: '#8a4a28', woodText: '#733a1d', teamA: '#8a3c20', teamB: '#2c4a86'}),
  // The editor of a voice: deep teal, orange cursor.
  art('spartito', 'Spartito digitale', 'dark', {ground: '#0b262c', felt: '#14424a', chalk: '#ecfaf8', wood: '#f2894e', woodText: '#ffb48a', teamA: '#5fd8cd', teamB: '#ffb27f'}),
  // Glow sticks in the dark.
  art('palco', 'Palco', 'dark', {ground: '#12123a', felt: '#262a72', chalk: '#f2f4ff', wood: '#f5d04a', woodText: '#f9df80', teamA: '#6be0da', teamB: '#ff9dbf'}),
  // A signal out of register.
  art('interferenza', 'Interferenza', 'dark', {ground: '#1a1420', felt: '#382a48', chalk: '#fbf4f8', wood: '#f2b441', woodText: '#f8cd7c', teamA: '#ff8ea6', teamB: '#7fdbe4'}),
  // On air alone: polka dots, pink and yellow in the dark.
  art('diretta', 'In diretta', 'dark', {ground: '#24105a', felt: '#45209a', chalk: '#fdf4ff', wood: '#ff7abc', woodText: '#ffa6d2', teamA: '#6fdcf3', teamB: '#ffe05a'}),
  // Sky, branches, red and mustard feathers.
  art('piccioni', 'Piccioni', 'light', {ground: '#d3e7f6', felt: '#fbfdff', chalk: '#1b2a36', wood: '#c03328', woodText: '#9a261d', teamA: '#a92a22', teamB: '#6b5200'}),
  // A screen in the dark, red and white roses.
  art('silicio', 'Cuore di silicio', 'dark', {ground: '#16122e', felt: '#2f2760', chalk: '#f7f3ff', wood: '#ff6f78', woodText: '#ffa3a8', teamA: '#ff989e', teamB: '#c3c0ff'}),
  // Salmon pink and crust.
  art('panetteria', 'Panetteria', 'light', {ground: '#fbd6cd', felt: '#fff9f5', chalk: '#431c28', wood: '#b03e5e', woodText: '#8a2a47', teamA: '#a0304f', teamB: '#7a4a14'}),
  // Red, black and white ink.
  art('fama', 'Quindici minuti', 'dark', {ground: '#7a0f13', felt: '#231012', chalk: '#fffaf7', wood: '#ff5a50', woodText: '#ffb0aa', teamA: '#ffffff', teamB: '#ffb35c'}),
  // Midnight woods, a cream moon, embers.
  art('bosco', 'Bosco di mezzanotte', 'dark', {ground: '#0c161c', felt: '#1d3a45', chalk: '#f4f8f6', wood: '#ff9a3c', woodText: '#ffc084', teamA: '#ffcf8f', teamB: '#84dccb'}),
];
