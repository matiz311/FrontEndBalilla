// Themes after art movements (ADR 0021): palettes and drawings are our own, made from the traits of each movement. No
// existing work is reproduced. The drawings are in components/ThemeArt.tsx.
import {tokensOf} from './theme-clubs';
import type {Theme} from './theme';

export type ArtId = 'classico' | 'bizantino' | 'gotico' | 'rinascimento' | 'barocco' | 'neoclassico'
  | 'impressionismo' | 'liberty' | 'futurismo' | 'astratto' | 'deco' | 'bauhaus' | 'surrealismo' | 'pop';

const art = (id: Exclude<ArtId, 'astratto'>, label: string, scheme: Theme['scheme'], s: Parameters<typeof tokensOf>[1]): Theme => ({id, label, scheme, art: id, tokens: tokensOf(scheme, s)});

export const artThemes: Theme[] = [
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
  // Broken touches of light on water.
  art('impressionismo', 'Impressionismo', 'light', {ground: '#e4ecf3', felt: '#fafcfd', chalk: '#22304a', wood: '#5b6fae', woodText: '#485a96', teamA: '#4a62a8', teamB: '#a34a6e'}),
  // Whiplash lines, sage and old rose.
  art('liberty', 'Liberty', 'light', {ground: '#e9ead6', felt: '#f9f8ec', chalk: '#26331f', wood: '#5d7a43', woodText: '#476031', teamA: '#4a6b35', teamB: '#a04561'}),
  // Speed: wedges and repeated outlines.
  art('futurismo', 'Futurismo', 'dark', {ground: '#14161f', felt: '#262a3b', chalk: '#fdf4ea', wood: '#f0692e', woodText: '#ff9d6d', teamA: '#ff9a5e', teamB: '#7cc6f0'}),
  // Fans and sunbursts, black and gold.
  art('deco', 'Déco', 'dark', {ground: '#0d1413', felt: '#17302e', chalk: '#f7f1e1', wood: '#cfa957', woodText: '#e6c883', teamA: '#e3c06f', teamB: '#8ad0c2'}),
  // Circle, square, triangle.
  art('bauhaus', 'Bauhaus', 'light', {ground: '#efeade', felt: '#fbf9f3', chalk: '#1a1a1a', wood: '#c8321f', woodText: '#ab2817', teamA: '#1f4f9c', teamB: '#bb2d1b'}),
  // A dream plain at dusk.
  art('surrealismo', 'Surrealismo', 'dark', {ground: '#152a3d', felt: '#20415a', chalk: '#fdf0dd', wood: '#e8a95f', woodText: '#f4c68d', teamA: '#f3bb78', teamB: '#a8dbe0'}),
  // Dots, panels, loud colour.
  art('pop', 'Pop art', 'light', {ground: '#fff0a8', felt: '#ffffff', chalk: '#161616', wood: '#d81e6a', woodText: '#b51457', teamA: '#0a62b0', teamB: '#c8185f'}),
];
