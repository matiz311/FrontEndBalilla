import {describe, expect, it} from 'vitest';
import {themes} from '../../src/lib/theme';

// WCAG 2.x contrast ratio between two #rrggbb colours.
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };

describe('temi dell’app (ADR 0018): contrasto del testo 4.5:1', () => {
  for (const t of themes) {
    it(t.label, () => {
      const k = t.tokens;
      const pairs: [string, string][] = [
        ['--chalk', '--ground'], ['--chalk', '--felt'], ['--chalk', '--felt-deep'], ['--muted', '--felt'], ['--muted', '--ground'],
        ['--team-a-text', '--felt'], ['--team-b-text', '--felt'], ['--wood-text', '--ground'], ['--ground', '--chalk'],
        ['--up', '--felt'], ['--down', '--felt'], ['--error', '--error-bg'], ['--chalk', '--info-bg'], ['--chalk', '--notice-bg'],
      ];
      for (const [fg, bg] of pairs) expect(ratio(k[fg]!, k[bg]!), `${t.id} ${fg} su ${bg}`).toBeGreaterThanOrEqual(4.5);
      expect(ratio(k['--wood-text']!, k['--felt-deep']!), `${t.id} titolo`).toBeGreaterThanOrEqual(4.5);
    });
  }
});
