// Every token of a theme from a few colours: used by the packs (packs/src) and by the player's own colours (compose.ts).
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
