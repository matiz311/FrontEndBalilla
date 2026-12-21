// App themes (ADR 0018, owner's request of 22/12/2026). Each theme sets the same design tokens of styles.css, so every
// screen follows it; the choice stays on this phone. «Automatico» follows the light or dark setting of the phone.
// Every theme keeps the contrast of DESIGN.md (4.5:1 for text): tests/unit/theme.test.ts checks it.

export type ThemeId = 'auto' | 'tavolo' | 'notte' | 'oceano' | 'legno' | 'neon' | 'bordeaux' | 'gesso';
type Tokens = Record<string, string>;
export interface Theme {id: Exclude<ThemeId, 'auto'>; label: string; scheme: 'dark' | 'light'; tokens: Tokens}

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
  {id: 'gesso', label: 'Gesso', scheme: 'light', tokens: {
    '--ground': '#f3f0e8', '--felt': '#ffffff', '--felt-alt': '#f8f6f0', '--felt-deep': '#e9e4d8', '--line': '#d8d1c1', '--line-strong': '#9c927c',
    '--chalk': '#1b2a21', '--muted': '#4c5a50', '--wood': '#8a5a2b', '--wood-text': '#7a4c20',
    '--team-a': '#2a6fc2', '--team-b': '#c4502f', '--team-a-text': '#1d5aa3', '--team-b-text': '#a63f22',
    '--up': '#1c6a3b', '--down': '#a63f22', '--error': '#8a1f0f', '--error-bg': '#fde4dd', '--info-bg': '#e2efe6', '--notice-bg': '#fbf0cc',
    '--focus': '#b36b00'}},
];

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

const listeners = new Set<(id: ThemeId) => void>();
export const onTheme = (fn: (id: ThemeId) => void) => { listeners.add(fn); return () => listeners.delete(fn); };

export function applyTheme(id: ThemeId = savedTheme()): void {
  const t = resolve(id);
  const root = document.documentElement;
  for (const [k, v] of Object.entries(t.tokens)) root.style.setProperty(k, v);
  root.style.colorScheme = t.scheme;
  root.dataset.theme = t.id;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.tokens['--ground']!);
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
