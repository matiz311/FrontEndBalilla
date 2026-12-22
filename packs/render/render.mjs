// Develops the rendered pictures of the packs (ADR 0026): packs/render/scenes.js in a headless Chromium, one WebP each in packs/art.
//   node packs/render/render.mjs [id ...]
// The pictures are committed: packs/build.mjs only wraps them, so a build never depends on the graphics of the machine.
import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from '@playwright/test';

const here = import.meta.dirname, WIDE = 540, TALL = 1170, MOST = 35_000;
const js = (await build({entryPoints: [join(here, 'scenes.js')], bundle: true, format: 'iife', globalName: 'pictures', write: false, logLevel: 'error'})).outputFiles[0].text;
const browser = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}), page = await browser.newPage();
page.on('pageerror', e => console.error(e.message)); page.on('console', m => { if (m.type() === 'error') console.error(m.text()); });
await page.setContent('<!doctype html><body></body>'); await page.addScriptTag({content: js});
const colours = join(here, '..', 'art', 'colours.json'); let palette = {}; try { palette = JSON.parse(readFileSync(colours, 'utf8')); } catch { /* first time */ }
const ids = process.argv.slice(2), all = await page.evaluate(() => Object.keys(window.pictures?.scenes ?? pictures.scenes));
for (const id of all.filter(x => !ids.length || ids.includes(x))) {
  const {data, quality, seen} = await page.evaluate(async ([id, w, h, most]) => {
    const big = await pictures.scenes[id](), small = document.createElement('canvas'); small.width = w; small.height = h; const x = small.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(big, 0, 0, w, h);
    // What the text of the app will find behind it: the average of every small square, one colour for each kind, the darkest and the lightest.
    const tiny = document.createElement('canvas'); tiny.width = w / 9; tiny.height = h / 9; const t = tiny.getContext('2d'); t.imageSmoothingQuality = 'high'; t.drawImage(small, 0, 0, tiny.width, tiny.height); const d = t.getImageData(0, 0, tiny.width, tiny.height).data, kinds = new Map(), lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; let dark = [255, 255, 255], pale = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) { const c = [d[i], d[i + 1], d[i + 2]], k = c.map(v => v >> 6).join(); if (!kinds.has(k)) kinds.set(k, c); if (lum(c) < lum(dark)) dark = c; if (lum(c) > lum(pale)) pale = c; }
    const seen = [...new Set([dark, pale, ...kinds.values()].map(c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('')))];
    for (let q = 0.86; ; q -= 0.04) { const url = small.toDataURL('image/webp', q); if (url.length * 0.75 <= most || q < 0.2) return {data: url.split(',')[1], quality: q, seen}; }
  }, [id, WIDE, TALL, MOST]);
  const file = Buffer.from(data, 'base64'); writeFileSync(join(here, '..', 'art', `${id}.webp`), file); palette[id] = seen; console.log(`${id}: ${Math.round(file.length / 1024)} KB, q ${quality.toFixed(2)}`);
}
await browser.close(); writeFileSync(colours, `{\n${all.filter(id => palette[id]).map(id => `  "${id}": ${JSON.stringify(palette[id])}`).join(',\n')}\n}\n`);
