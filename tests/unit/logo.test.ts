import {readFileSync, readdirSync} from 'node:fs';
import {describe, expect, it} from 'vitest';

// The logo files come from tools/icons.py (npm run icons): what the pages, the manifest and Android point to must exist
// and have the declared size.
const read = (f: string) => readFileSync(new URL(`../../${f}`, import.meta.url));
const png = (f: string) => { const b = read(f); expect(b.toString('latin1', 1, 4)).toBe('PNG'); return `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`; };
const pages = ['', 'classifica/', 'condiviso/', 'dispositivo/', 'invito/'];

describe('logo', () => {
  it.each(['public/favicon.ico', 'site/favicon.ico'])('%s contiene 16, 32 e 48 px', f => {
    const b = read(f);
    expect([b.readUInt16LE(0), b.readUInt16LE(2)]).toEqual([0, 1]);
    const sizes = Array.from({length: b.readUInt16LE(4)}, (_, i) => b.readUInt8(6 + i * 16));
    expect(sizes.sort((x, y) => x - y)).toEqual([16, 32, 48]);
  });

  it('icone del manifest nelle misure dichiarate', () => {
    const {icons} = JSON.parse(read('public/manifest.webmanifest').toString()) as {icons: {src: string; sizes: string}[]};
    for (const i of icons) expect(png(`public${i.src}`), i.src).toBe(i.sizes);
  });

  it('ogni pagina usa la favicon', () => {
    expect(read('index.html').toString()).toContain('href="/favicon.ico"');
    for (const p of pages) expect(read(`site/${p}index.html`).toString(), p).toContain(`href="${p && '../'}favicon.ico"`);
  });

  it('Android: ogni densità ha i livelli dell’icona adattiva, monocromo compreso', () => {
    const res = 'android/app/src/main/res/';
    const sizes = {mdpi: 108, hdpi: 162, xhdpi: 216, xxhdpi: 324, xxxhdpi: 432};
    for (const [d, s] of Object.entries(sizes)) for (const layer of ['foreground', 'monochrome']) expect(png(`${res}mipmap-${d}/ic_launcher_${layer}.png`)).toBe(`${s}x${s}`);
    for (const f of readdirSync(new URL(`../../${res}mipmap-anydpi-v26`, import.meta.url))) expect(read(`${res}mipmap-anydpi-v26/${f}`).toString(), f).toContain('@mipmap/ic_launcher_monochrome');
  });
});
