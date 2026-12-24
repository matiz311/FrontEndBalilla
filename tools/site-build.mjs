// Builds the showcase website (site/) into a static folder for GitHub Pages: the news of the latest release and the APK
// link of that version. Fonts (SIL Open Font License, licences in site/fonts) and icons are served by the site itself;
// the pages only call the public GitHub API (latest release) and the public board.
//   node tools/site-build.mjs <outDir> <RELEASE_NOTES.it.md of the latest release> <version X.Y.Z>
import {cpSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';

const [out = '_site', notesFile, version] = process.argv.slice(2);
if (!notesFile || !/^\d+\.\d+\.\d+$/.test(version ?? '')) throw new Error('Uso: node tools/site-build.mjs <out> <note> <X.Y.Z>');
const root = new URL('..', import.meta.url).pathname;
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>');

// Player notes: "## X.Y.Z — date" and a bold lead paragraph. The home shows the lead of the published version.
function news(markdown) {
  const sections = markdown.split(/^## /m).slice(1).map(block => {
    const m = /^(\d+\.\d+\.\d+)\s+—\s+(.+)$/.exec(block.split('\n', 1)[0].trim());
    return m && {version: m[1], date: m[2], lead: /^\*\*(.+?)\*\*/m.exec(block)?.[1]};
  }).filter(Boolean);
  const r = sections.find(s => s.version === version) ?? sections[0];
  if (!r) throw new Error('RELEASE_NOTES.it.md senza versioni');
  return `<p class="news-when">Versione ${esc(r.version)}, ${esc(r.date)}</p>` + (r.lead ? `\n        <p class="news">${inline(r.lead)}</p>` : '');
}

const notes = readFileSync(notesFile, 'utf8');
const apkUrl = `https://github.com/matiz311/FrontEndBalilla/releases/download/v${version}/balilla-${version}.apk`;
const html = readFileSync(join(root, 'site/index.html'), 'utf8')
  .replaceAll('{{VERSION}}', esc(version)).replaceAll('{{APK_URL}}', apkUrl)
  .replace('{{NEWS}}', () => news(notes));
if (/\{\{[A-Z_]+\}\}/.test(html)) throw new Error('segnaposto non sostituito');

rmSync(out, {recursive: true, force: true});
cpSync(join(root, 'site'), out, {recursive: true});
writeFileSync(join(out, 'index.html'), html);
writeFileSync(join(out, '.nojekyll'), '');
// The inner pages (invitation, new device...) only carry the version and the APK link of the latest release.
for (const file of readdirSync(out, {recursive: true}).filter(f => String(f).endsWith('.html') && String(f) !== 'index.html')) {
  const path = join(out, String(file));
  const page = readFileSync(path, 'utf8').replaceAll('{{VERSION}}', esc(version)).replaceAll('{{APK_URL}}', apkUrl);
  if (/\{\{[A-Z_]+\}\}/.test(page)) throw new Error(`segnaposto non sostituito in ${file}`);
  writeFileSync(path, page);
}
console.log(`Sito vetrina ${version} in ${out}`);
