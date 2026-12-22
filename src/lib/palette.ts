// Colours of the player card in tune with the app theme (ADR 0019). A card colour is a hue, not a fixed paint: every
// theme sets how light and how vivid it may be, so any card sits well on any theme. Everything the card draws (badge,
// cover, drawn patterns, frame) comes from the few tones computed here.
import type {CardFrame, CardPattern} from './cards';
import type {CardColor} from './types';
import type {Theme} from './theme';

type RGB = [number, number, number];
const rgb = (hex: string): RGB => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255) as RGB;
const hex = (c: RGB) => '#' + c.map(v => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('');
const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const gam = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

/** WCAG 2.x contrast ratio between two #rrggbb colours. */
export function contrast(a: string, b: string): number {
  const lum = (h: string) => { const [r, g, bl] = rgb(h).map(lin) as RGB; return 0.2126 * r + 0.7152 * g + 0.0722 * bl; };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
}
export const mix = (a: string, b: string, share: number) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v * share + y[i]! * (1 - share)) as RGB); };

// OKLCH, where equal lightness looks equally light whatever the hue (Björn Ottosson's OKLab).
export function lch(h: string): [number, number, number] {
  const [r, g, b] = rgb(h).map(lin) as RGB;
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b),
    s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), Math.atan2(B, A)];
}
export function fromLch(L: number, C: number, H: number): string {
  // Out of the screen's gamut the colour loses strength, never its hue.
  for (let c = C; ; c -= 0.01) {
    const A = Math.max(0, c) * Math.cos(H), B = Math.max(0, c) * Math.sin(H);
    const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3, m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3, s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
    const out = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s] as RGB;
    if (c <= 0 || out.every(v => v >= -0.001 && v <= 1.001)) return hex(out.map(v => gam(Math.max(0, v))) as RGB);
  }
}

/** Hue sources; '' (the theme's own accent), felt, wood and chalk follow the theme itself. */
const HUES: Partial<Record<CardColor, string>> = {blue: '#4a7fd6', coral: '#e8764f', gold: '#d9a52e', violet: '#8f74dc', teal: '#35ad9d', felt: '#2f8f5f'};

export interface Tones {
  /** Badge and accents. */ bg: string;
  /** Icon or initial on `bg`, at least 4.5:1. */ ink: string;
  /** Cover ground. */ soft: string;
  /** Second tone of the drawn covers. */ mid: string;
}
export function tones(color: CardColor, theme: Theme): Tones {
  const t = theme.tokens, dark = theme.scheme === 'dark', felt = t['--felt']!, deep = t['--felt-deep']!;
  const own = color === 'chalk' ? t['--chalk']! : color === 'wood' ? t['--wood-text']! : t['--wood']!, hue = HUES[color];
  const [ownL, c, h] = lch(hue ?? own);
  const strength = hue ? Math.min(c, 0.115) : c;
  let L = hue ? (dark ? 0.75 : 0.52) : ownL, bg = hue ? fromLch(L, strength, h) : own;
  // The badge must stand out from the panel it sits on.
  while (contrast(bg, felt) < 3 && L > 0.3 && L < 0.92) { L += dark ? 0.02 : -0.02; bg = fromLch(L, strength, h); }
  const ink = [t['--ground']!, t['--chalk']!, '#ffffff'].find(i => contrast(i, bg) >= 4.5) ?? '#000000';
  return {bg, ink, soft: mix(bg, deep, 0.3), mid: mix(bg, deep, 0.58)};
}

/** Ready looks: a colour, a drawn cover and a frame chosen to go together, on whatever theme is in use. */
export interface Look {id: string; label: string; color: CardColor; pattern: CardPattern; frame: CardFrame}
export const LOOKS: Look[] = [
  {id: 'tema', label: 'Come il tema', color: '', pattern: '', frame: ''},
  {id: 'campo', label: 'Campo', color: 'felt', pattern: 'pitch', frame: 'team'},
  {id: 'torneo', label: 'Torneo', color: 'gold', pattern: 'stripes', frame: 'gold'},
  {id: 'officina', label: 'Officina', color: 'chalk', pattern: 'carbon', frame: 'silver'},
  {id: 'lido', label: 'Lido', color: 'teal', pattern: 'waves', frame: 'team'},
  {id: 'bar', label: 'Bar', color: 'wood', pattern: 'dots', frame: 'wood'},
  {id: 'manifesto', label: 'Manifesto', color: 'coral', pattern: 'abstract', frame: ''},
  {id: 'notturna', label: 'Notturna', color: 'blue', pattern: 'gradient', frame: 'silver'},
];
export const lookOf = (c: {color: CardColor; pattern: CardPattern; frame: CardFrame}) =>
  LOOKS.find(l => l.color === c.color && l.pattern === c.pattern && l.frame === c.frame) ?? null;
