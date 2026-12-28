import {execFileSync} from 'node:child_process';
import {existsSync, mkdtempSync, readFileSync, readdirSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {afterAll, beforeAll, describe, expect, it} from 'vitest';
import {themes} from '../../src/lib/theme';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = (f: string) => readFileSync(join(root, f), 'utf8');
const css = read('site/base.css');
const picker = [...read('site/index.html').matchAll(/<button type="button" data-pick="(\w+)".*<\/span>(.+)<\/button>/g)].map(m => ({id: m[1]!, label: m[2]!}));
const tokens = (id: string) => {
  const block = new RegExp(`\\[data-table="${id}"\\] \\{([^}]+)\\}`).exec(css)![1]!;
  return Object.fromEntries([...block.matchAll(/(--[\w-]+): (#[0-9a-f]{6});/g)].map(m => [m[1]!, m[2]!]));
};
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };

describe('sito vetrina: tavoli', () => {
  it('scelta, stili e theme.js elencano gli stessi sei tavoli', () => {
    const listed = /TABLES = \[([^\]]+)\]/.exec(read('site/theme.js'))![1]!.match(/\w+/g);
    expect(picker.map(p => p.id)).toEqual(listed);
    expect(picker).toHaveLength(6);
  });
  it.each(picker)('$label: colori dell’app e contrasto 4.5:1', ({id, label}) => {
    const app = themes.find(t => t.id === id)!, site = tokens(id);
    expect(app.label).toBe(label);
    expect(Object.keys(site)).toHaveLength(12);
    for (const [name, value] of Object.entries(site)) expect(value, name).toBe(app.tokens[name]);
    const k = (n: string) => site[`--${n}`]!;
    for (const [text, ground] of [['chalk', 'ground'], ['chalk', 'felt'], ['chalk', 'felt-deep'], ['muted', 'ground'], ['muted', 'felt'], ['muted', 'felt-deep'],
      ['team-a-text', 'ground'], ['team-b-text', 'ground']] as const) expect(ratio(k(text), k(ground)), `${text} su ${ground}`).toBeGreaterThanOrEqual(4.5);
    for (const team of ['team-a', 'team-b']) expect(ratio(k('ground'), k(team)), `numero su ${team}`).toBeGreaterThanOrEqual(3);  // 80 px digits
  });
});

describe('sito vetrina: build', () => {
  let out = '', pages: string[] = [];
  beforeAll(() => {
    out = mkdtempSync(join(tmpdir(), 'balilla-sito-'));
    execFileSync(process.execPath, [join(root, 'tools/site-build.mjs'), out, join(root, 'RELEASE_NOTES.it.md'), '0.5.3']);
    pages = readdirSync(out, {recursive: true}).map(String).filter(f => f.endsWith('.html'));
  });
  afterAll(() => rmSync(out, {recursive: true, force: true}));

  it('cinque pagine complete, con file e sezioni che esistono', () => {
    expect(pages).toHaveLength(5);
    for (const p of pages) {
      const html = readFileSync(join(out, p), 'utf8');
      expect(html, p).not.toMatch(/\{\{/);
      expect(html, p).toContain('theme.js');
      for (const [, url] of html.matchAll(/(?:href|src)="([^"#][^"]*)"/g)) {
        if (!/^https:/.test(url!)) expect(existsSync(join(out, dirname(p), url!)), `${p}: ${url}`).toBe(true);
      }
      for (const [, id] of html.matchAll(/href="#([\w-]+)"/g)) expect(html, `${p}: #${id}`).toContain(`id="${id}"`);
    }
  });
  it('novità e APK della versione indicata', () => {
    const home = readFileSync(join(out, 'index.html'), 'utf8');
    expect(home).toContain('Versione 0.5.3, 22 dicembre 2026');
    expect(home).toContain('/releases/download/v0.5.3/balilla-0.5.3.apk');
  });
  it('ogni pagina con il pulsante di download ha l’aiuto', () => {
    const withButton = pages.filter(p => readFileSync(join(out, p), 'utf8').includes('data-apk '));
    expect(withButton.sort()).toEqual(['dispositivo/index.html', 'index.html', 'invito/index.html']);
    for (const p of withButton) expect(readFileSync(join(out, p), 'utf8'), p).toMatch(/<script src="(\.\.\/)?download\.js" defer>/);
  });
  it('niente segnapunti, niente codice nella pagina', () => {
    for (const p of pages) {
      const html = readFileSync(join(out, p), 'utf8');
      expect(html, p).not.toMatch(/segnapunti|pallottoliere|abacus|bead/i);
      expect(html, p).not.toMatch(/<style|<script>| style="| on\w+="|unsafe-inline/);
    }
  });
});
