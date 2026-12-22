import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync, readdirSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {backdropGrounds, cityLook, compose, distance, hexes, overBackdrop, palette, readColors, CHANNELS} from '../../src/lib/compose';
import {newsOf, readCatalog, readPack} from '../../src/lib/packs';
import {contrast, mix} from '../../src/lib/palette';
import {builtInIds, builtInPacks, themes} from '../../src/lib/theme';
import {sources} from '../../packs/src';

const file = (f: string) => readFileSync(`public/packs/${f}`, 'utf8');
const catalog = readCatalog(JSON.parse(file('catalog-2.json')));

describe('pacchetti scaricabili (ADR 0022)', () => {
  it('i file pubblicati corrispondono ai sorgenti', () => { execFileSync('node', ['packs/build.mjs', '--check']); });
  it('ogni pacchetto è integro, leggibile e senza doppioni con l’app', () => {
    expect(catalog).toHaveLength(sources.length);
    expect(readdirSync('public/packs').sort()).toEqual([...catalog.map(p => p.file), 'catalog-2.json'].sort());
    const ids = new Set(builtInIds);
    for (const p of catalog) {
      const text = file(p.file), pack = readPack(JSON.parse(text))!;
      expect(createHash('sha256').update(text).digest('hex')).toBe(p.sha256);
      expect([pack.id, pack.version, pack.themes.length]).toEqual([p.id, p.version, p.themes]);
      for (const t of pack.themes) { expect(ids.has(t.id), t.id).toBe(false); ids.add(t.id); }
    }
  });
  it('un pacchetto sbagliato è rifiutato per intero', () => {
    const good = JSON.parse(file(catalog.find(p => p.id === 'antica')!.file)), bad = (fn: (x: any) => void) => { const x = structuredClone(good); fn(x); return readPack(x); };
    expect(readPack(good)).not.toBeNull();
    for (const fn of [(x: any) => { x.format = 2; }, (x: any) => { x.themes = []; }, (x: any) => { x.themes[0].tokens['--ground'] = 'url(https://x.example)'; }, (x: any) => { delete x.themes[1].tokens['--felt']; },
      (x: any) => { x.themes[0].label = '<b>x</b>'; }, (x: any) => { x.themes[0].art.scene = '<img src=x>'; }, (x: any) => { x.themes[1].id = x.themes[0].id; }, (x: any) => { x.themes[0].id = '../x'; }]) expect(bad(fn)).toBeNull();
    // Unknown fields never reach the app.
    const extra = structuredClone(good); extra.themes[0].script = 'x'; extra.themes[0].tokens['--evil'] = '#000000';
    expect(Object.keys(readPack(extra)!.themes[0]!)).not.toContain('script');
    expect(readPack(extra)!.themes[0]!.tokens['--evil']).toBeUndefined();
    expect(readCatalog({format: 1, packs: [{...catalog[0], file: '../../altro.json'}, {...catalog[0], access: 'boh'}]})).toEqual([]);
  });
});

describe('novità: i pacchetti escono senza una release dell’app', () => {
  const [a, b] = catalog as [typeof catalog[0], typeof catalog[0]], mine = (p: typeof a, version: number) => [{format: 1 as const, id: p.id, label: p.label, version, themes: []}];
  it('nuovo è ciò che non è mai stato mostrato, o la versione successiva di uno installato', () => {
    expect(newsOf([a, b], {[a.id]: a.version}, [])).toEqual([b.id]);
    expect(newsOf([a, b], {[a.id]: a.version, [b.id]: b.version}, [])).toEqual([]);
    expect(newsOf([a], {[a.id]: a.version - 1}, []), 'aggiornato ma non installato').toEqual([]);
    expect(newsOf([a], {[a.id]: a.version - 1}, mine(a, a.version - 1))).toEqual([a.id]);
    expect(newsOf([a], {[a.id]: a.version}, mine(a, a.version - 1)), 'già annunciato').toEqual([]);
    expect(newsOf([a], {}, mine(a, a.version))).toEqual([]);
  });
});

describe('tavolozze: ogni colore su ogni parte resta leggibile', () => {
  const colors = [...new Set([...builtInPacks, ...sources].flatMap(p => palette(p.themes)))], bases = ['tavolo', 'gesso', 'torino-bn', 'milano-na'].map(id => [...themes, ...sources.flatMap(p => p.themes)].find(t => t.id === id)!);
  const check = (k: Record<string, string>, name: string) => {
    if (!/^team/.test(name) && contrast(k['--wood']!, k['--felt']!) < 3) expect.fail(`${name}: aste`);
    for (const [fg, bg, min] of [['--chalk', '--ground', 4.5], ['--chalk', '--felt', 4.5], ['--chalk', '--felt-deep', 4.5], ['--muted', '--felt', 4.5], ['--muted', '--ground', 4.5], ['--wood-text', '--ground', 4.5], ['--wood-text', '--felt', 4.5],
      ['--team-a-text', '--felt', 4.5], ['--team-b-text', '--felt', 4.5], ['--ground', '--team-a', 4.5], ['--ground', '--team-b', 4.5], ['--team-a', '--felt', 3], ['--team-b', '--felt', 3],
      ['--up', '--felt', 4.5], ['--down', '--felt', 4.5], ['--chalk', '--info-bg', 4.5], ['--chalk', '--notice-bg', 4.5]] as const)
      if (contrast(k[fg]!, k[bg]!) < min) expect.fail(`${name}: ${fg} ${k[fg]} su ${bg} ${k[bg]} = ${contrast(k[fg]!, k[bg]!).toFixed(2)}`);
  };
  for (const base of bases) it(base.label, () => {
    for (const part of CHANNELS) for (const c of colors) check(compose(base, {[part]: c}).tokens, `${part} ${c}`);
    for (const [i, c] of colors.entries()) check(compose(base, {ground: c, accent: colors[(i * 7 + 3) % colors.length], teamA: colors[(i * 11 + 5) % colors.length], teamB: colors[(i * 13 + 1) % colors.length]}).tokens, `misto ${i}`);
  });
  it('una parte cambiata non tocca le altre', () => {
    const base = bases[0]!, k = compose(base, {teamA: '#1767c7'}).tokens;
    expect(Object.keys(k).filter(x => k[x] !== base.tokens[x])).toEqual(['--team-a', '--team-a-text']);
  });
  it('senza colori propri il tema non cambia; valori non validi ignorati', () => {
    expect(compose(bases[0]!, {})).toBe(bases[0]);
    expect(readColors({ground: 'red', accent: '#12345g', teamA: '#ABCDEF', teamB: '#a1b2c3', altro: '#000000'})).toEqual({teamB: '#a1b2c3'});
    expect(distance('#ff0000', '#ff0000')).toBe(0);
  });
});

describe('disegno dietro la pagina (ADR 0021)', () => {
  const art = [...themes, ...sources.flatMap(p => p.themes)].filter(t => t.art);
  it('sedici temi d’arte e dodici del Coro sintetico', () => expect(art).toHaveLength(28));
  for (const t of art) it(`${t.label}: le scritte si leggono sul colore peggiore del disegno`, () => {
    const k = overBackdrop(t).tokens;
    for (const g of backdropGrounds(t)) for (const x of ['--chalk', '--muted', '--wood-text', '--team-a-text', '--team-b-text', '--up', '--down']) expect(contrast(k[x]!, g), `${x} ${k[x]} su ${g}`).toBeGreaterThanOrEqual(4.5);
    for (const x of ['--muted', '--wood-text']) expect(contrast(k[x]!, k['--felt']!), `${x} su un riquadro`).toBeGreaterThanOrEqual(4.5);
  });
});

describe('la squadra A veste la città (ADR 0023)', () => {
  const cities = sources.flatMap(p => p.themes).filter(t => t.crest);
  it('cinquanta città, tutte da scaricare; nell’app solo Tavoli e Atmosfere', () => { expect(cities).toHaveLength(50); expect(builtInPacks.map(p => p.label)).toEqual(['Tavoli', 'Atmosfere']); expect(themes.filter(t => t.crest || t.art)).toEqual([]); });
  for (const t of cities) it(t.label, () => {
    const look = cityLook(t, {}), k = overBackdrop(look).tokens, fill = k['--goal-a']!, a = Number(k['--goal-a-art-opacity']);
    expect(a, 'lo scudetto si vede').toBeGreaterThanOrEqual(0.14);
    for (const c of [fill, ...hexes(t.crest!).map(c => mix(c, fill, a))]) expect(contrast(k['--goal-a-ink']!, c), `Gol su ${c}`).toBeGreaterThanOrEqual(4.5);
    for (const g of backdropGrounds(look)) for (const x of ['--chalk', '--muted', '--wood-text', '--team-a-text', '--team-b-text', '--up', '--down']) expect(contrast(k[x]!, g), `${x} su ${g}`).toBeGreaterThanOrEqual(4.5);
    for (const x of ['--team-a', '--team-b']) { expect(contrast(k[x]!, k['--felt']!), x).toBeGreaterThanOrEqual(3); expect(contrast(k[x]!, k['--ground']!), `Gol ${x}`).toBeGreaterThanOrEqual(4.5); }
    expect(distance(k['--team-a']!, k['--team-b']!), 'squadre diverse').toBeGreaterThanOrEqual(0.15);
    expect(distance(fill, k['--team-b']!), 'pulsanti diversi').toBeGreaterThanOrEqual(0.15);
  });
  it('un colore scelto dal giocatore vince su quello della città', () => {
    const t = cities[0]!, own = {teamA: '#2f9a5f'}; expect(distance(cityLook(compose(t, own), own).tokens['--goal-a']!, '#2f9a5f')).toBeLessThan(0.2);
  });
});
