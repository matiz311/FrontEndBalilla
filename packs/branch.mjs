// Prepares the `packs` branch, where the Android app downloads the packs (ADR 0022).
//   node packs/branch.mjs <checkout of the packs branch>
// Files are only added, never removed: apps already out keep reading catalog.json and the packs it lists.
import {copyFileSync, existsSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';

/** Packs that apps 0.5.1 and 0.5.2 can install too. The others hold themes those apps already carry, and would be refused. */
const EVERYWHERE = ['coro'];

const from = join(import.meta.dirname, '..', 'public', 'packs'), to = process.argv[2];
if (!to || !existsSync(join(to, 'catalog.json'))) { console.error('Uso: node packs/branch.mjs <cartella del ramo packs>'); process.exit(1); }
const read = f => JSON.parse(readFileSync(f, 'utf8'));
const now = read(join(from, 'catalog-2.json')), old = read(join(to, 'catalog.json'));
for (const f of readdirSync(from)) copyFileSync(join(from, f), join(to, f));
for (const id of EVERYWHERE) {
  const pack = now.packs.find(p => p.id === id), at = old.packs.findIndex(p => p.id === id);
  if (at < 0) old.packs.push(pack); else old.packs[at] = pack;
}
writeFileSync(join(to, 'catalog.json'), JSON.stringify(old, null, 1) + '\n');
for (const p of [...old.packs, ...now.packs]) if (!existsSync(join(to, p.file))) { console.error(`Manca ${p.file}`); process.exit(1); }
console.log(`catalog.json: ${old.packs.map(p => `${p.id} v${p.version}`).join(', ')}\ncatalog-2.json: ${now.packs.map(p => `${p.id} v${p.version}`).join(', ')}`);
