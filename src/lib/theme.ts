// App themes (ADR 0018, owner's request of 22/12/2026). Each theme sets the same design tokens of styles.css, so every
// screen follows it; the choice stays on this phone. «Automatico» follows the light or dark setting of the phone.
// Every theme keeps the contrast of DESIGN.md (4.5:1 for text): tests/unit/theme.test.ts checks it.

import {store} from './store';
import {clubThemes, type Kit} from './theme-clubs';
import {artThemes, type ArtId} from './theme-art';

export type ThemeId = 'auto' | 'tavolo' | 'notte' | 'oceano' | 'legno' | 'neon' | 'bordeaux' | 'gesso'
  | 'rovere' | 'cremisi' | 'torneo' | 'estate' | 'argento' | 'faggio' | 'astratto'
  | 'napoli' | 'torino-bn' | 'milano-na' | 'milano-rn' | 'bologna' | 'roma-gr' | 'roma-bc' | 'firenze' | 'bergamo' | 'torino-gr' | 'genova' | 'cagliari'
  | 'como' | 'frosinone' | 'lecce' | 'monza' | 'parma' | 'sassuolo' | 'udine' | 'venezia' | ArtId
  | 'modena' | 'verona' | 'chievo' | 'brescia' | 'cremona' | 'vicenza' | 'piacenza' | 'carpi' | 'novara' | 'treviso' | 'cesena' | 'ferrara' | 'genova-blu' | 'spezia'
  | 'ancona' | 'ascoli' | 'bari' | 'benevento' | 'catania' | 'crotone' | 'empoli' | 'livorno' | 'messina' | 'palermo' | 'perugia' | 'pescara' | 'pisa' | 'reggio' | 'salerno' | 'siena';
type Tokens = Record<string, string>;
export interface Theme {id: Exclude<ThemeId, 'auto'>; label: string; scheme: 'dark' | 'light'; tokens: Tokens; /** City themes only: the shirt of their symbol. */ kit?: Kit; /** Art themes only: their drawing. */ art?: ArtId}

const dark = (t: Partial<Tokens>): Tokens => ({
  '--team-a': '#7db7f5', '--team-b': '#f59a7b', '--team-a-text': '#a9d0f9', '--team-b-text': '#f9bba3',
  '--up': '#a6e3bd', '--down': '#f5b39a', '--error': '#ffc2b3', '--focus': '#f0a500', ...t,
} as Tokens);

export const themes: Theme[] = [
  {id: 'tavolo', label: 'Tavolo', scheme: 'dark', tokens: dark({
    '--ground': '#0c3324', '--felt': '#0f5132', '--felt-alt': '#0e4a2e', '--felt-deep': '#0a2b1e', '--line': '#1d6a47', '--line-strong': '#2c7a55',
    '--chalk': '#e9efe6', '--muted': '#b9cbbf', '--wood': '#b07a45', '--wood-text': '#d9a670',
    '--error-bg': '#4a2219', '--info-bg': '#13432d', '--notice-bg': '#3d3416'})},
  {id: 'notte', label: 'Notte', scheme: 'dark', tokens: dark({
    '--ground': '#07090c', '--felt': '#14171c', '--felt-alt': '#111419', '--felt-deep': '#0b0d11', '--line': '#262b33', '--line-strong': '#3a414c',
    '--chalk': '#eef1f5', '--muted': '#aab3bf', '--wood': '#d1a24c', '--wood-text': '#e7c37a',
    '--error-bg': '#3a1c17', '--info-bg': '#17222c', '--notice-bg': '#332b14'})},
  {id: 'oceano', label: 'Oceano', scheme: 'dark', tokens: dark({
    '--ground': '#081c2e', '--felt': '#0e2c47', '--felt-alt': '#0c2740', '--felt-deep': '#061624', '--line': '#1b4a72', '--line-strong': '#2a5f8c',
    '--chalk': '#e8f1f8', '--muted': '#b4c8d8', '--wood': '#3fc1b0', '--wood-text': '#7fdccf',
    '--team-a': '#9cc8f7', '--team-a-text': '#bcdbfa',
    '--error-bg': '#47221e', '--info-bg': '#12324c', '--notice-bg': '#3a3418'})},
  {id: 'legno', label: 'Legno', scheme: 'dark', tokens: dark({
    '--ground': '#22150c', '--felt': '#3a2516', '--felt-alt': '#342113', '--felt-deep': '#1a1009', '--line': '#5a3c25', '--line-strong': '#72503a',
    '--chalk': '#f6ece1', '--muted': '#d6c2ad', '--wood': '#e0b44a', '--wood-text': '#f0cf7e',
    '--error-bg': '#4a2219', '--info-bg': '#2e2a17', '--notice-bg': '#43361a'})},
  {id: 'neon', label: 'Neon', scheme: 'dark', tokens: dark({
    '--ground': '#120b24', '--felt': '#1f1540', '--felt-alt': '#1b1239', '--felt-deep': '#0c071a', '--line': '#382a63', '--line-strong': '#4b3a80',
    '--chalk': '#f1ecff', '--muted': '#c3b8e6', '--wood': '#ff4fb3', '--wood-text': '#ff8fcf', '--focus': '#33e1ff',
    '--error-bg': '#45173a', '--info-bg': '#211a4a', '--notice-bg': '#3a2a1a'})},
  {id: 'bordeaux', label: 'Bordeaux', scheme: 'dark', tokens: dark({
    '--ground': '#230a12', '--felt': '#3d1220', '--felt-alt': '#36101c', '--felt-deep': '#18060c', '--line': '#5e2235', '--line-strong': '#7a3248',
    '--chalk': '#fbecef', '--muted': '#dcbcc4', '--wood': '#d9a24c', '--wood-text': '#efc57e',
    '--error-bg': '#521c18', '--info-bg': '#2f1a22', '--notice-bg': '#43321a'})},
  // Inspired by the tables on sale (22/12/2026): grey oak home tables, crimson and matte-black tournament cabinets with
  // yellow and black players and pink balls, light-blue outdoor tables on green glass, white-and-silver and natural
  // beech café tables with red and blue players.
  {id: 'rovere', label: 'Rovere grigio', scheme: 'dark', tokens: dark({
    '--ground': '#1c1d1b', '--felt': '#2d2f2b', '--felt-alt': '#292b27', '--felt-deep': '#161715', '--line': '#464943', '--line-strong': '#5d615a',
    '--chalk': '#eeefe9', '--muted': '#c0c3b9', '--wood': '#b9a27e', '--wood-text': '#d8c6a4',
    '--error-bg': '#45231c', '--info-bg': '#263027', '--notice-bg': '#3a3420'})},
  {id: 'cremisi', label: 'Cremisi', scheme: 'dark', tokens: dark({
    '--ground': '#1c0708', '--felt': '#3a0d10', '--felt-alt': '#330b0e', '--felt-deep': '#140405', '--line': '#5c1a1e', '--line-strong': '#7a272c',
    '--chalk': '#fdeeee', '--muted': '#e3bfc0', '--wood': '#c9c9cf', '--wood-text': '#e1e1e6',
    '--team-a': '#8fc1f7', '--team-a-text': '#b9d8fa', '--team-b': '#ffcf5a', '--team-b-text': '#ffe08f', '--down': '#ffd0b8', '--error': '#ffd2c6',
    '--error-bg': '#4f1414', '--info-bg': '#2d1416', '--notice-bg': '#3e2c12'})},
  {id: 'torneo', label: 'Torneo', scheme: 'dark', tokens: dark({
    '--ground': '#0b0b0b', '--felt': '#1a1a1a', '--felt-alt': '#161616', '--felt-deep': '#070707', '--line': '#2e2e2e', '--line-strong': '#474747',
    '--chalk': '#f4f4f4', '--muted': '#b8b8b8', '--wood': '#ff5fa2', '--wood-text': '#ff9cc6',
    '--team-a': '#ffd23f', '--team-a-text': '#ffe27a', '--team-b': '#bfc7d1', '--team-b-text': '#dde3ea',
    '--error-bg': '#3d1a17', '--info-bg': '#14241a', '--notice-bg': '#332b10'})},
  {id: 'estate', label: 'Azzurro estate', scheme: 'dark', tokens: dark({
    '--ground': '#05283a', '--felt': '#0a4761', '--felt-alt': '#093f57', '--felt-deep': '#031d2a', '--line': '#16688a', '--line-strong': '#2482a6',
    '--chalk': '#eef9fd', '--muted': '#bfe0ec', '--wood': '#7ed957', '--wood-text': '#a6e88a',
    '--team-a': '#cfe6fb', '--team-a-text': '#dcedfc', '--team-b': '#ffb199', '--team-b-text': '#ffc9b8', '--up': '#b6efc9', '--down': '#ffc9b8', '--error': '#ffd2c6',
    '--error-bg': '#4a2420', '--info-bg': '#0d3a4f', '--notice-bg': '#3b3818'})},
  {id: 'argento', label: 'Bianco e argento', scheme: 'light', tokens: {
    '--ground': '#eef0f2', '--felt': '#ffffff', '--felt-alt': '#f6f7f9', '--felt-deep': '#e3e6ea', '--line': '#d3d8de', '--line-strong': '#8a939e',
    '--chalk': '#1c2229', '--muted': '#4d5761', '--wood': '#6b7580', '--wood-text': '#4a535d',
    '--team-a': '#1f5fae', '--team-b': '#c0392b', '--team-a-text': '#1d56a0', '--team-b-text': '#a8321f',
    '--up': '#1c6a3b', '--down': '#a8321f', '--error': '#8a1f0f', '--error-bg': '#fde4dd', '--info-bg': '#e4ecf4', '--notice-bg': '#fbf0cc',
    '--focus': '#b36b00'}},
  {id: 'faggio', label: 'Faggio', scheme: 'light', tokens: {
    '--ground': '#f1e4cf', '--felt': '#fbf4e8', '--felt-alt': '#f6ecdc', '--felt-deep': '#e8d6b8', '--line': '#dcc7a4', '--line-strong': '#937c5b',
    '--chalk': '#2b1d0e', '--muted': '#5a4831', '--wood': '#2f6b3a', '--wood-text': '#285c31',
    '--team-a': '#1f5fae', '--team-b': '#c0392b', '--team-a-text': '#1b529a', '--team-b-text': '#9e3520',
    '--up': '#285c31', '--down': '#9e3520', '--error': '#8a1f0f', '--error-bg': '#fde4dd', '--info-bg': '#e5efdc', '--notice-bg': '#f8ebc4',
    '--focus': '#a35f00'}},
  // Abstract (owner's request of 22/12/2026, from a cubist-style poster): cream paper, black lines, slate blue and
  // burnt orange. Its picture is in components/ThemeArt.tsx.
  {id: 'astratto', label: 'Astratto', scheme: 'light', art: 'astratto', tokens: {
    '--ground': '#efe3c8', '--felt': '#f8f0de', '--felt-alt': '#f4ead3', '--felt-deep': '#e7d8b8', '--line': '#cbb892', '--line-strong': '#1d1d1b',
    '--chalk': '#1d1d1b', '--muted': '#4a463e', '--wood': '#c4561a', '--wood-text': '#9a4212',
    '--team-a': '#56728a', '--team-b': '#d0711f', '--team-a-text': '#3b5468', '--team-b-text': '#8f4510',
    '--up': '#2f5d3a', '--down': '#8f4510', '--error': '#8a1f0f', '--error-bg': '#f9ddd2', '--info-bg': '#e3e6e3', '--notice-bg': '#f6e6b8',
    '--focus': '#3b5468'}},
  {id: 'gesso', label: 'Gesso', scheme: 'light', tokens: {
    '--ground': '#f3f0e8', '--felt': '#ffffff', '--felt-alt': '#f8f6f0', '--felt-deep': '#e9e4d8', '--line': '#d8d1c1', '--line-strong': '#9c927c',
    '--chalk': '#1b2a21', '--muted': '#4c5a50', '--wood': '#8a5a2b', '--wood-text': '#7a4c20',
    '--team-a': '#2a6fc2', '--team-b': '#c4502f', '--team-a-text': '#1d5aa3', '--team-b-text': '#a63f22',
    '--up': '#1c6a3b', '--down': '#a63f22', '--error': '#8a1f0f', '--error-bg': '#fde4dd', '--info-bg': '#e2efe6', '--notice-bg': '#fbf0cc',
    '--focus': '#b36b00'}},
  ...clubThemes,
  ...artThemes,
];

/** Themes come in packs (ADR 0020): one is opened at a time, so the list stays short. Every theme is in exactly one. */
export interface ThemePack {id: string; label: string; themes: Theme['id'][]}
export const packs: ThemePack[] = [
  {id: 'tavoli', label: 'Tavoli', themes: ['tavolo', 'legno', 'rovere', 'cremisi', 'torneo', 'estate', 'argento', 'faggio']},
  {id: 'atmosfere', label: 'Atmosfere', themes: ['notte', 'oceano', 'neon', 'bordeaux', 'gesso']},
  {id: 'antica', label: 'Arte antica', themes: ['classico', 'bizantino', 'gotico', 'rinascimento', 'barocco', 'neoclassico']},
  {id: 'moderna', label: 'Arte moderna', themes: ['impressionismo', 'liberty', 'futurismo', 'astratto', 'deco', 'bauhaus', 'surrealismo', 'pop']},
  {id: 'grandi', label: 'I Migliori di Italia', themes: ['napoli', 'torino-bn', 'milano-na', 'milano-rn', 'bologna', 'roma-gr']},
  {id: 'citta', label: 'Italia', themes: ['roma-bc', 'firenze', 'bergamo', 'torino-gr', 'genova', 'cagliari',
    'udine', 'parma', 'lecce', 'sassuolo', 'como', 'monza', 'venezia', 'frosinone']},
  {id: 'nord', label: 'Amarcord Nord', themes: ['modena', 'verona', 'chievo', 'brescia', 'cremona', 'vicenza', 'piacenza', 'carpi', 'novara', 'treviso', 'cesena', 'ferrara', 'genova-blu', 'spezia']},
  {id: 'sud', label: 'Amarcord Centro-Sud', themes: ['ancona', 'ascoli', 'bari', 'benevento', 'catania', 'crotone', 'empoli', 'livorno', 'messina', 'palermo', 'perugia', 'pescara', 'pisa', 'reggio', 'salerno', 'siena']},
];
export const packOf = (id: ThemeId) => packs.find(p => (p.themes as ThemeId[]).includes(id)) ?? packs[0]!;

export const themeChoices: {id: ThemeId; label: string}[] = [{id: 'auto', label: 'Automatico'}, ...themes.map(t => ({id: t.id, label: t.label}))];
const KEY = 'balilla.theme';

export function savedTheme(): ThemeId {
  try {
    const v = localStorage.getItem(KEY) as ThemeId | null;
    return v && themeChoices.some(c => c.id === v) ? v : 'tavolo';
  } catch { return 'tavolo'; }
}

/** The theme actually shown: «Automatico» is Gesso with a light phone, Tavolo with a dark one. */
export function resolve(id: ThemeId): Theme {
  if (id === 'auto') {
    const light = typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: light)').matches;
    return themes.find(t => t.id === (light ? 'gesso' : 'tavolo'))!;
  }
  return themes.find(t => t.id === id) ?? themes[0]!;
}

/** The theme on screen, for what is computed from it (card colours, src/lib/palette.ts). */
export const shown = store<Theme>(themes[0]!);

const listeners = new Set<(id: ThemeId) => void>();
export const onTheme = (fn: (id: ThemeId) => void) => { listeners.add(fn); return () => listeners.delete(fn); };

export function applyTheme(id: ThemeId = savedTheme()): void {
  const t = resolve(id);
  const root = document.documentElement;
  for (const [k, v] of Object.entries(t.tokens)) root.style.setProperty(k, v);
  root.style.colorScheme = t.scheme;
  root.dataset.theme = t.id;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.tokens['--ground']!);
  shown.set(t);
}

export function setTheme(id: ThemeId): void {
  try { localStorage.setItem(KEY, id); } catch { /* storage off: the theme lasts until the app closes */ }
  applyTheme(id);
  listeners.forEach(fn => fn(id));
}

/** At start, before the first frame; «Automatico» follows the phone when it switches between light and dark. */
export function startThemes(): void {
  applyTheme();
  try { matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => { if (savedTheme() === 'auto') applyTheme('auto'); }); } catch { /* old WebView */ }
}
