import {describe, expect, it} from 'vitest';
import {builtInPacks, themes as builtIn} from '../../src/lib/theme';
import {distance} from '../../src/lib/compose';
import {sources} from '../../packs/src';

// The themes of the app and those of the packs published apart (ADR 0022) follow the same rules.
const themes = [...builtIn, ...sources.flatMap(p => p.themes)];
const packs = [...builtInPacks, ...sources];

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

describe('pacchetti di temi (ADR 0020)', () => {
  it('ogni tema sta in un solo pacchetto', () => {
    expect(packs.flatMap(p => p.themes.map(t => t.id)).sort()).toEqual(themes.map(t => t.id).sort());
  });
  for (const t of themes.filter(x => x.kit || (x.art && x.id !== 'astratto'))) it(`${t.label}: squadre, «Gol» e aste si distinguono`, () => {
    const k = t.tokens;
    for (const team of ['--team-a', '--team-b']) {
      expect(ratio(k['--ground']!, k[team]!), `Gol su ${team}`).toBeGreaterThanOrEqual(4.5);
      expect(ratio(k[team]!, k['--felt']!), `${team} sul campo`).toBeGreaterThanOrEqual(3);
    }
    expect(ratio(k['--wood']!, k['--felt']!), 'aste').toBeGreaterThanOrEqual(3);
    expect(k['--team-a']).not.toBe(k['--team-b']);
  });
  it('una città per ognuna delle cinquanta squadre in prima divisione dal 2000-01', () => {
    const cities = themes.filter(t => t.kit);
    expect(cities).toHaveLength(50);
    expect(new Set(cities.map(t => t.label)).size).toBe(50);
    expect(new Set(cities.map(t => t.tokens['--ground']! + t.tokens['--felt']!)).size, 'nessun tema doppio').toBe(50);
  });
  it('nomi di città, mai di club o di campionato', () => {
    const text = [...themes, ...packs].map(x => x.label).join(' | ');
    expect(text).not.toMatch(/juve|inter\b|milan\b|lazio|fiorentina|atalanta|genoa|samp|udinese|cremonese|\bspal\b|chievo|hellas|reggina|salernitana|serie a|calcio|\bfc\b|\bac\b|\bus\b/i);
  });
  it('uno scudetto nostro per ogni città, tutti diversi (ADR 0023)', () => {
    const cities = themes.filter(t => t.kit);
    for (const t of cities) {
      expect(t.crest, t.id).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg".*<\/svg>$/);
      expect(t.crest, t.id).not.toMatch(/NaN|undefined|<text|href/);
    }
    expect(new Set(cities.map(t => t.crest)).size).toBe(50);
    expect(themes.filter(t => !t.kit && t.crest)).toEqual([]);
  });
  it('Coro sintetico: quadri verticali, squadre ben distinte, nessun marchio, personaggio, autore o brano nei nomi (ADR 0025)', () => {
    const pack = sources.find(p => p.id === 'coro')!;
    for (const t of pack.themes) {
      expect(distance(t.tokens['--team-a']!, t.tokens['--team-b']!), t.id).toBeGreaterThan(0.1);
      expect(t.art!.scene, `${t.id} in verticale`).toContain('viewBox="0 0 180 390"');
      // One picture, carried inside: nothing is ever loaded from elsewhere. Its colours are declared, or the contrast could not be checked.
      expect(t.art!.scene, t.id).toMatch(/^<svg [^>]+>(<path d="M0 0" fill="#[0-9a-f]{6}"\/>){3,}<image width="180" height="390" preserveAspectRatio="none" href="data:image\/webp;base64,[A-Za-z0-9+/=]+"\/><\/svg>$/);
      expect(t.art!.frieze, t.id).not.toMatch(/NaN|undefined|<text|<image|href/);
    }
    expect([pack, ...pack.themes].map(t => t.label).join(' | ')).not.toMatch(/vocaloid|teto|miku|gumi|\brin\b|\blen\b|luka|kaito|meiko|utau|synthesizer|videomancer|seven dollars|paperwork|remember to breathe|mesmerizer|psycho mode|birdbrain|machine love|fukkireta|clout|thousand nights|mille notti|jamie paige|levia/i);
  });
});
