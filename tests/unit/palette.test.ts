import {describe, expect, it} from 'vitest';
import {contrast, LOOKS, lookOf, tones} from '../../src/lib/palette';
import {themes} from '../../src/lib/theme';
import {colors} from '../../src/lib/social';
import type {CardColor} from '../../src/lib/types';

describe('colori della scheda su ogni tema (ADR 0019)', () => {
  for (const t of themes) it(t.label, () => {
    for (const c of Object.keys(colors) as CardColor[]) {
      const k = tones(c, t), name = `${t.id} ${c || 'tema'}`;
      expect(contrast(k.ink, k.bg), `${name}: iniziale`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(k.bg, t.tokens['--felt']!), `${name}: stacco dal pannello`).toBeGreaterThanOrEqual(3);
      expect(contrast(k.mid, k.soft), `${name}: disegno visibile`).toBeGreaterThanOrEqual(1.2);
    }
  });
  it('gli abbinamenti sono distinti e riconosciuti', () => {
    for (const l of LOOKS) expect(lookOf(l)?.id).toBe(l.id);
    expect(lookOf({color: 'violet', pattern: 'waves', frame: 'gold'})).toBeNull();
  });
});
