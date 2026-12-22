// Builds the theme packs (ADR 0022): public/packs/catalog-2.json and one file per pack, named after its content hash.
//   node packs/build.mjs           writes the files
//   node packs/build.mjs --check   fails when the files do not match packs/src (CI, through the unit tests)
import {createHash} from 'node:crypto';
import {mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';

const root = join(import.meta.dirname, '..'), out = join(root, 'public', 'packs'), check = process.argv.includes('--check');
const tmp = mkdtempSync(join(tmpdir(), 'packs-'));
await build({entryPoints: [join(root, 'packs/src/index.ts')], bundle: true, format: 'esm', platform: 'node', outfile: join(tmp, 'p.mjs'), jsx: 'automatic', jsxImportSource: 'preact', logLevel: 'error'});
const {sources} = await import(pathToFileURL(join(tmp, 'p.mjs')));
rmSync(tmp, {recursive: true});

const files = new Map();
const catalog = {format: 1, packs: sources.map(p => {
  const body = JSON.stringify({format: 1, id: p.id, version: p.version, label: p.label, themes: p.themes});
  const sha256 = createHash('sha256').update(body).digest('hex'), file = `${p.id}-${sha256.slice(0, 12)}.json`;
  files.set(file, body);
  return {id: p.id, version: p.version, label: p.label, access: p.access, themes: p.themes.length, file, bytes: Buffer.byteLength(body), sha256,
    swatches: p.themes.slice(0, 8).map(t => [t.kit?.a ?? t.tokens['--felt'], t.kit?.b ?? t.tokens['--wood']])};
})};
// The catalogue changes name when apps already out could not install what it offers: catalog.json, for 0.5.1 and 0.5.2, lives on the packs branch (packs/branch.mjs).
files.set('catalog-2.json', JSON.stringify(catalog, null, 1) + '\n');

if (check) {
  const bad = [...files].filter(([f, body]) => { try { return readFileSync(join(out, f), 'utf8') !== body; } catch { return true; } }).map(([f]) => f);
  if (bad.length) { console.error(`Pacchetti non aggiornati (${bad.join(', ')}): node packs/build.mjs`); process.exit(1); }
} else {
  mkdirSync(out, {recursive: true});
  for (const f of readdirSync(out)) if (!files.has(f)) rmSync(join(out, f));
  for (const [f, body] of files) writeFileSync(join(out, f), body);
}
for (const p of catalog.packs) console.log(`${p.id} v${p.version}: ${p.themes} temi, ${Math.round(p.bytes / 1024)} KB`);
