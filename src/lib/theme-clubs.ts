// Themes in the colours of Italian football cities (ADR 0020). Colours and places of the city only: no crest, club name or
// mascot. Their symbol is our own table-football man wearing a shirt in those colours (components/TableMan.tsx).
import {mix} from './palette';
import type {Theme} from './theme';

/** The little man's shirt: vertical stripes, or one colour with its trim. */
export interface Kit {cut: 'stripes' | 'plain'; a: string; b: string; /** Third colour, for the hem. */ c?: string}

interface Seed {ground: string; felt: string; chalk: string; wood: string; woodText: string; teamA: string; teamB: string; aText?: string; bText?: string; focus?: string}
/** Every token of a theme from a few colours; the contrast is checked by tests/unit/theme.test.ts. */
export const tokensOf = (scheme: Theme['scheme'], s: Seed): Theme['tokens'] => {
  const dark = scheme === 'dark';
  return {
    '--ground': s.ground, '--felt': s.felt, '--felt-alt': mix(s.felt, s.ground, 0.75), '--felt-deep': dark ? mix(s.ground, '#000000', 0.75) : mix(s.ground, s.chalk, 0.94),
    '--line': mix(s.chalk, s.felt, 0.18), '--line-strong': mix(s.chalk, s.felt, dark ? 0.34 : 0.5),
    '--chalk': s.chalk, '--muted': mix(s.chalk, s.felt, dark ? 0.76 : 0.74), '--wood': s.wood, '--wood-text': s.woodText,
    '--team-a': s.teamA, '--team-b': s.teamB, '--team-a-text': s.aText ?? (dark ? mix(s.teamA, '#ffffff', 0.7) : s.teamA), '--team-b-text': s.bText ?? (dark ? mix(s.teamB, '#ffffff', 0.7) : s.teamB),
    ...(dark ? {'--up': '#b6efc9', '--down': '#ffd0b8', '--error': '#ffd2c6', '--error-bg': '#4f1a14', '--info-bg': mix(s.felt, s.ground, 0.5), '--notice-bg': '#3e3212', '--focus': s.focus ?? '#f0a500'}
      : {'--up': '#1c6a3b', '--down': '#a8321f', '--error': '#8a1f0f', '--error-bg': '#fde4dd', '--info-bg': mix(s.ground, '#ffffff', 0.7), '--notice-bg': '#fbf0cc', '--focus': s.focus ?? '#a35f00'}),
  };
};
export const build = (id: Theme['id'], label: string, scheme: Theme['scheme'], kit: Kit, s: Seed): Theme => ({id, label, scheme, kit, tokens: tokensOf(scheme, s)});

export const clubThemes: Theme[] = [
  build('napoli', 'Vesuvio azzurro', 'dark', {cut: 'plain', a: '#2d9fe0', b: '#ffffff'},
    {ground: '#062a4a', felt: '#0b4877', chalk: '#f2f9ff', wood: '#7fd0f5', woodText: '#a8dff8', teamA: '#8ed3f7', teamB: '#ffb199'}),
  build('torino-bn', 'Mole bianconera', 'light', {cut: 'stripes', a: '#111111', b: '#ffffff'},
    {ground: '#eeeeee', felt: '#ffffff', chalk: '#111111', wood: '#111111', woodText: '#2b2b2b', teamA: '#1a1a1a', teamB: '#8a5f00', bText: '#7d5600'}),
  build('milano-na', 'Navigli nerazzurri', 'dark', {cut: 'stripes', a: '#1767c7', b: '#0a0a0a'},
    {ground: '#05070d', felt: '#0b2856', chalk: '#eef4ff', wood: '#4b93f0', woodText: '#93bff8', teamA: '#7db7f5', teamB: '#f2c25b'}),
  build('milano-rn', 'Duomo rossonero', 'dark', {cut: 'stripes', a: '#d3202b', b: '#0a0a0a'},
    {ground: '#150506', felt: '#211a1a', chalk: '#fbf1f1', wood: '#e8464c', woodText: '#ff9a9a', teamA: '#ff8a85', teamB: '#d9dde3'}),
  build('bologna', 'Due Torri rossoblù', 'dark', {cut: 'stripes', a: '#b3202e', b: '#1b2f5e'},
    {ground: '#0c1730', felt: '#18294f', chalk: '#f1f4fb', wood: '#e0525d', woodText: '#f7a3a9', teamA: '#93b8f5', teamB: '#f58f95'}),
  build('roma-gr', 'Colosseo giallorosso', 'dark', {cut: 'plain', a: '#8e1b2a', b: '#f2b233'},
    {ground: '#36090f', felt: '#58101b', chalk: '#fff3ea', wood: '#f2b233', woodText: '#f9cd73', teamA: '#f7bd4a', teamB: '#f0e4dc', focus: '#ffd98a'}),
  build('roma-bc', 'Tevere biancoceleste', 'light', {cut: 'plain', a: '#8fcdf0', b: '#ffffff'},
    {ground: '#dff0fa', felt: '#ffffff', chalk: '#0d2a40', wood: '#2f86b8', woodText: '#1b5f88', teamA: '#1f6a9c', teamB: '#a8422a'}),
  build('firenze', 'Ponte Vecchio viola', 'dark', {cut: 'plain', a: '#5f2da0', b: '#ffffff'},
    {ground: '#1f1038', felt: '#371c60', chalk: '#f6f0ff', wood: '#c7b3ea', woodText: '#ddd0f5', teamA: '#cdb0f8', teamB: '#ffc98f'}),
  build('bergamo', 'Città Alta nerazzurra', 'light', {cut: 'stripes', a: '#1d5fa8', b: '#111111'},
    {ground: '#e3ecf6', felt: '#ffffff', chalk: '#0c1a2b', wood: '#1d5fa8', woodText: '#184f8c', teamA: '#1d5fa8', teamB: '#3a3a3a'}),
  build('torino-gr', 'Cuore granata', 'dark', {cut: 'plain', a: '#7a1f33', b: '#ffffff'},
    {ground: '#260a11', felt: '#4a1522', chalk: '#fcf0ee', wood: '#e0cdb2', woodText: '#efe2cf', teamA: '#f3a6b0', teamB: '#e3dccf'}),
  build('genova', 'Lanterna rossoblù', 'dark', {cut: 'stripes', a: '#a81e2d', b: '#14264f'},
    {ground: '#0a1430', felt: '#4a101c', chalk: '#fdf1f1', wood: '#7ea4e8', woodText: '#b3caf6', teamA: '#a3c1f6', teamB: '#ffd08a'}),
  build('cagliari', 'Isola rossoblù', 'light', {cut: 'stripes', a: '#b3202e', b: '#1f3f7d'},
    {ground: '#f3ece6', felt: '#ffffff', chalk: '#14213f', wood: '#b3202e', woodText: '#9c1c28', teamA: '#1f3f7d', teamB: '#b3202e'}),
  build('como', 'Lario azzurro', 'dark', {cut: 'plain', a: '#1f4fd0', b: '#ffffff'},
    {ground: '#0a1c5c', felt: '#1637a0', chalk: '#f3f6ff', wood: '#dfe8ff', woodText: '#dfe8ff', teamA: '#b9cdff', teamB: '#ffc48f'}),
  build('frosinone', 'Ciociaria giallazzurra', 'light', {cut: 'plain', a: '#f7d21e', b: '#1f5fae'},
    {ground: '#fff5c4', felt: '#ffffff', chalk: '#0f2c5c', wood: '#1f5fae', woodText: '#1a5296', teamA: '#1f5fae', teamB: '#806000'}),
  build('lecce', 'Salento giallorosso', 'light', {cut: 'stripes', a: '#f5c518', b: '#c8281e'},
    {ground: '#fdeed6', felt: '#ffffff', chalk: '#3a0d08', wood: '#c8281e', woodText: '#a82117', teamA: '#b3231a', teamB: '#7a5a00'}),
  build('monza', 'Villa Reale biancorossa', 'light', {cut: 'plain', a: '#c4122f', b: '#ffffff'},
    {ground: '#f8e6e8', felt: '#ffffff', chalk: '#2a0a0e', wood: '#c4122f', woodText: '#a80f28', teamA: '#b81029', teamB: '#4a4a4a'}),
  build('parma', 'Ducato gialloblù', 'dark', {cut: 'stripes', a: '#f5d033', b: '#1b3f94'},
    {ground: '#0a1f4a', felt: '#15357a', chalk: '#f5f8ff', wood: '#f5d033', woodText: '#f9df74', teamA: '#f7d94f', teamB: '#c3d3f7', focus: '#ffffff'}),
  build('sassuolo', 'Ceramica neroverde', 'dark', {cut: 'stripes', a: '#18a558', b: '#0a0a0a'},
    {ground: '#070b09', felt: '#0c4527', chalk: '#effaf3', wood: '#45cf85', woodText: '#86e3b0', teamA: '#7fe0ab', teamB: '#ffc48f'}),
  build('udine', 'Friuli bianconero', 'dark', {cut: 'stripes', a: '#ffffff', b: '#111111'},
    {ground: '#0d0d0d', felt: '#262626', chalk: '#f7f7f7', wood: '#e8e8e8', woodText: '#e8e8e8', teamA: '#e6e6e6', teamB: '#f0b95a'}),
  build('venezia', 'Laguna arancioverde', 'dark', {cut: 'plain', a: '#111111', b: '#f58233', c: '#1f8a55'},
    {ground: '#0a120e', felt: '#1e2622', chalk: '#f8f4ef', wood: '#f58233', woodText: '#ffb27d', teamA: '#ff9d5c', teamB: '#6fd6a0'}),
];
