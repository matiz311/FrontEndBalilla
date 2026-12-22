// Own colours on a theme (ADR 0022), the way colour palettes work in games: the player picks a colour of any palette for
// one part of the app. A pick is respected as a hue; its lightness moves only as far as the text needs to stay readable.
import {contrast, fromLch, lch, mix} from './palette';
import {tokensOf} from './theme-seed';
import type {Theme} from './theme';

export const CHANNELS = ['ground', 'accent', 'teamA', 'teamB'] as const;
export type Channel = typeof CHANNELS[number];
export type Colors = Partial<Record<Channel, string>>;
export const channelNames: Record<Channel, string> = {ground: 'Sfondo', accent: 'Accento', teamA: 'Squadra A', teamB: 'Squadra B'};

export function readColors(x: unknown): Colors {
  const out: Colors = {};
  if (x && typeof x === 'object') for (const c of CHANNELS) { const v = (x as Record<string, unknown>)[c]; if (typeof v === 'string' && /^#[0-9a-f]{6}$/.test(v)) out[c] = v; }
  return out;
}

/** The nearest lightness of `color` that reaches every contrast asked, going away from the background. */
export function fit(color: string, dark: boolean, needs: [string, number][]): string {
  const ok = (c: string) => needs.every(([bg, min]) => contrast(c, bg) >= min);
  if (ok(color)) return color;
  const [L0, C, H] = lch(color);
  for (let L = L0; L > 0 && L < 1; L += dark ? 0.01 : -0.01) { const c = fromLch(L, C, H); if (ok(c)) return c; }
  return dark ? '#ffffff' : '#000000';
}

export function compose(t: Theme, colors: Colors): Theme {
  if (!CHANNELS.some(c => colors[c])) return t;
  let scheme = t.scheme, k = {...t.tokens};
  if (colors.ground) {
    const [L, C, H] = lch(colors.ground);
    scheme = L < 0.62 ? 'dark' : 'light';
    const seed = scheme === 'dark'
      ? {ground: fromLch(Math.min(0.24, Math.max(0.14, L * 0.6)), Math.min(C, 0.1), H), felt: fromLch(Math.min(0.37, Math.max(0.24, L)), Math.min(C, 0.13), H), chalk: fromLch(0.965, Math.min(C, 0.012), H)}
      : {ground: fromLch(Math.max(0.93, L), Math.min(C, 0.06), H), felt: fromLch(0.99, Math.min(C, 0.006), H), chalk: fromLch(0.2, Math.min(C, 0.035), H)};
    k = tokensOf(scheme, {...seed, wood: k['--wood']!, woodText: k['--wood-text']!, teamA: k['--team-a']!, teamB: k['--team-b']!});
  }
  const dark = scheme === 'dark', ground = k['--ground']!, felt = k['--felt']!, deep = k['--felt-deep']!;
  const wood = colors.accent ?? k['--wood']!, a = colors.teamA ?? k['--team-a']!, b = colors.teamB ?? k['--team-b']!;
  // A part the player did not touch keeps the theme's exact colour, unless the ground under it changed.
  if (colors.accent || colors.ground) {
    k['--wood'] = fit(wood, dark, [[felt, 3], [ground, 3]]);
    k['--wood-text'] = fit(colors.accent ?? k['--wood-text']!, dark, [[felt, 4.5], [ground, 4.5], [deep, 4.5]]);
  }
  for (const [name, c, own] of [['--team-a', a, colors.teamA], ['--team-b', b, colors.teamB]] as const) {
    if (!own && !colors.ground) continue;
    k[name] = fit(c, dark, [[ground, 4.5], [felt, 3]]);
    k[`${name}-text`] = fit(k[name]!, dark, [[felt, 4.5], [ground, 4.5]]);
  }
  return {...t, scheme, tokens: k};
}

// ---- City themes: team A wears the city (ADR 0023)
/** Set only by a city theme: ground, text and crest of the «Gol» of team A. */
export const CITY_VARS = ['--goal-a', '--goal-a-ink', '--goal-a-edge', '--goal-a-art', '--goal-a-art-opacity'] as const;
const grey = (c: string) => lch(c)[1] < 0.03;
/** The colour people call the team by: the first strong one that stands out on the field, else black or white. */
export function mainColor(t: Theme): string {
  const k = t.kit!, felt = t.tokens['--felt']!, all = [k.a, k.b, ...(k.c ? [k.c] : [])], strong = all.filter(c => !grey(c));
  return strong.find(c => contrast(c, felt) >= 2) ?? strong[0] ?? all.sort((x, y) => contrast(y, felt) - contrast(x, felt))[0]!;
}
export const hexes = (svg: string): string[] => [...new Set(svg.match(/#[0-9a-f]{6}\b/gi) ?? [])];
export function cityLook(t: Theme, own: Colors): Theme {
  if (!t.crest || !t.kit) return t;
  const k = {...t.tokens}, dark = t.scheme === 'dark', felt = k['--felt']!, ground = k['--ground']!, was = k['--team-a']!;
  const fill = own.teamA ? was : mainColor(t);
  if (!own.teamA) {
    k['--team-a'] = fit(fill, dark, [[ground, 4.5], [felt, 3]]);
    k['--team-a-text'] = fit(fill, dark, [[ground, 4.5], [felt, 4.5]]);
    // The other team must not look like it: neither on the field nor on the two buttons.
    const far = (c: string) => Math.min(distance(c, k['--team-a']!), distance(c, fill));
    if (!own.teamB && far(k['--team-b']!) < 0.16) {
      const others = [k['--team-b']!, was, k['--chalk']!, ...['#e0a020', '#2f86d0', '#2f9a5f'].map(c => fit(c, dark, [[ground, 4.5], [felt, 3]]))];
      const pick = others.find(c => far(c) >= 0.16) ?? others.sort((x, y) => far(y) - far(x))[0]!;
      k['--team-b'] = pick; k['--team-b-text'] = fit(pick, dark, [[ground, 4.5], [felt, 4.5]]);
    }
  }
  // «Gol»: the team's true colour, its crest behind the word, as visible as the word allows.
  const paints = hexes(t.crest);
  let best: [string, string, number] = [fill, '#ffffff', 0];
  search: for (const ground2 of [fill, ...[5.4, 6, 6.6, 7.2].flatMap(r => [fit(fill, false, [['#ffffff', r]]), fit(fill, true, [['#101218', r]])])]) for (const a of [0.3, 0.26, 0.22, 0.18, 0.14]) for (const ink of ['#ffffff', '#101218'])
    if ([ground2, ...paints.map(c => mix(c, ground2, a))].every(c => contrast(ink, c) >= 4.5)) { best = [ground2, ink, a]; break search; }
  k['--goal-a'] = best[0]; k['--goal-a-ink'] = best[1]; k['--goal-a-art-opacity'] = String(best[2]);
  k['--goal-a-edge'] = contrast(best[0], felt) >= 3 && contrast(best[0], ground) >= 3 ? 'transparent' : k['--team-a-text']!;
  k['--goal-a-art'] = `url("data:image/svg+xml,${encodeURIComponent(t.crest)}")`;
  return {...t, tokens: k};
}

/** How much of the drawing (art themes) or of the crest (cities) shows behind the page: a hint of it, the interface stays in front. */
export const BACKDROP = 0.2;
/** Every colour the ground can take with the drawing behind it. */
export const backdropGrounds = (t: Theme): string[] => t.art || t.crest ? [...new Set((t.art?.scene ?? t.crest!).match(/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi) ?? [])]
  .map(c => mix(c.length === 4 ? `#${[...c.slice(1)].map(x => x + x).join('')}` : c, t.tokens['--ground']!, BACKDROP)) : [];
const ON_GROUND = ['--chalk', '--muted', '--wood-text', '--team-a-text', '--team-b-text', '--up', '--down'];
/** Text written straight on the page stays readable (4.5:1) on the worst colour of the drawing behind it. */
export function overBackdrop(t: Theme): Theme {
  const needs = backdropGrounds(t).map((c): [string, number] => [c, 4.5]);
  return needs.length ? {...t, tokens: {...t.tokens, ...Object.fromEntries(ON_GROUND.map(k => [k, fit(t.tokens[k]!, t.scheme === 'dark', needs)]))}} : t;
}

/** How far two colours look from each other (OKLab distance); under 0.1 two teams are easily mixed up. */
export function distance(x: string, y: string): number {
  const p = ([L, C, H]: [number, number, number]) => [L, C * Math.cos(H), C * Math.sin(H)] as const, a = p(lch(x)), b = p(lch(y));
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/** The colours of a pack as a palette: greys first, then around the wheel, each from light to dark; near-twins once. */
export function palette(themes: Theme[]): string[] {
  const all = themes.flatMap(({tokens: k, kit}) => [kit?.a, kit?.b, kit?.c, k['--felt'], k['--wood'], k['--team-a'], k['--team-b'], k['--ground']]).filter((c): c is string => !!c);
  const kept: string[] = [];
  for (const c of all) if (kept.every(x => distance(x, c) > 0.05)) kept.push(c);
  const key = (c: string) => { const [L, C, H] = lch(c); return [C < 0.03 ? -1 : Math.floor(((H + 2 * Math.PI) % (2 * Math.PI)) / (Math.PI / 6)), -L] as const; };
  return kept.map(c => [key(c), c] as const).sort(([x], [y]) => x[0] - y[0] || x[1] - y[1]).map(([, c]) => c);
}
