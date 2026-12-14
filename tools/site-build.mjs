// Builds the showcase website (site/) into a static folder for GitHub Pages: the table illustration, the player notes
// of the latest release and the APK link of that version. Fonts (SIL Open Font License, licences in site/fonts) and
// icons are served by the site itself; the page only calls the public GitHub API for the latest release.
//   node tools/site-build.mjs <outDir> <RELEASE_NOTES.it.md of the latest release> <version X.Y.Z>
import {cpSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';

const [out = '_site', notesFile, version] = process.argv.slice(2);
if (!notesFile || !/^\d+\.\d+\.\d+$/.test(version ?? '')) throw new Error('Uso: node tools/site-build.mjs <out> <note> <X.Y.Z>');
const root = new URL('..', import.meta.url).pathname;
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>');

// Player notes: "## X.Y.Z — date", a bold lead paragraph, bullet items; the latest three versions.
function releases(markdown, count = 3) {
  const sections = markdown.split(/^## /m).slice(1).map(block => {
    const [head, ...rest] = block.split('\n');
    const m = /^(\d+\.\d+\.\d+)\s+—\s+(.+)$/.exec(head.trim());
    if (!m) return null;
    const body = rest.join('\n');
    const lead = /^\*\*(.+?)\*\*[ \t]*(.*)$/m.exec(body);
    const items = [...body.matchAll(/^- (.+)$/gm)].map(x => x[1]);
    return {version: m[1], date: m[2], lead: lead ? `<b>${inline(lead[1])}</b> ${inline(lead[2])}` : '', items};
  }).filter(Boolean).slice(0, count);
  if (!sections.length) throw new Error('RELEASE_NOTES.it.md senza versioni');
  return sections.map(r => `<article class="release"><h3>Versione ${esc(r.version)} <time>${esc(r.date)}</time></h3>` +
    (r.lead ? `<p>${r.lead}</p>` : '') + (r.items.length ? `<ul>${r.items.map(i => `<li>${inline(i)}</li>`).join('')}</ul>` : '') +
    '</article>').join('\n      ');
}

// Top-down foosball table: 8 rods (goalkeeper, defence, attack, midfield of each team, in table order), players in the
// team colours, chalk lines, the two goals and the score abacus on the side rail.
function table() {
  const W = 1000, H = 600, fx = 90, fy = 80, fw = 820, fh = 440;
  const rods = [['a', 1], ['a', 2], ['b', 3], ['a', 5], ['b', 5], ['a', 3], ['b', 2], ['b', 1]];
  const parts = [];
  parts.push(`<rect x="40" y="40" width="${W - 80}" height="${H - 80}" rx="26" fill="#7a5230"/>`);
  parts.push(`<rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="10" fill="#146240"/>`);
  for (let i = 0; i < 8; i++) if (i % 2) parts.push(`<rect x="${fx + (fw / 8) * i}" y="${fy}" width="${fw / 8}" height="${fh}" fill="#16693f" opacity="0.55"/>`);
  const chalk = 'fill="none" stroke="#e9efe6" stroke-width="3" opacity="0.85"';
  parts.push(`<rect x="${fx + 6}" y="${fy + 6}" width="${fw - 12}" height="${fh - 12}" rx="6" ${chalk}/>`);
  parts.push(`<line x1="${fx + fw / 2}" y1="${fy + 6}" x2="${fx + fw / 2}" y2="${fy + fh - 6}" ${chalk}/>`);
  parts.push(`<circle cx="${fx + fw / 2}" cy="${fy + fh / 2}" r="58" ${chalk}/>`);
  for (const side of [0, 1]) {
    const x = side ? fx + fw - 6 - 70 : fx + 6;
    parts.push(`<rect x="${x}" y="${fy + fh / 2 - 95}" width="70" height="190" ${chalk}/>`);
    parts.push(`<rect x="${side ? fx + fw : fx - 18}" y="${fy + fh / 2 - 55}" width="18" height="110" fill="#1b1f1c"/>`);
  }
  // Each rod is a group that slides along its axis; each man has a body (.fig, swings when kicking) and a head.
  rods.forEach(([team, n], i) => {
    const x = fx + fw / 16 + (fw / 8) * i;
    const colour = team === 'a' ? '#7db7f5' : '#f59a7b';
    const handleBottom = team === 'a';  // team A handles on the near side, team B on the far side
    parts.push(`<g class="rod" data-team="${team}" data-x="${x}">`);
    parts.push(`<line x1="${x}" y1="22" x2="${x}" y2="${H - 22}" stroke="#c9ced1" stroke-width="7" stroke-linecap="round"/>`);
    parts.push(`<rect x="${x - 13}" y="${handleBottom ? H - 30 : -2}" width="26" height="32" rx="9" fill="#b07a45"/>`);
    for (let k = 0; k < n; k++) {
      const y = fy + (fh / (n + 1)) * (k + 1);
      parts.push(`<g class="man" data-y="${y}" transform="translate(${x} ${y})">` +
        `<rect class="fig" x="-15" y="-21" width="30" height="42" rx="11" fill="${colour}" stroke="#0f3a25" stroke-width="2"/>` +
        `<circle r="7" fill="#0f3a25" opacity="0.35"/></g>`);
    }
    parts.push('</g>');
  });
  // Score abacus on the two short rails, as on real tables: 10 beads per team, slid to the scoring side. The page
  // opens at 8-8; the ninth bead of each team (.bead9) slides up when that team scores in the animation.
  for (const [x, colour, team] of [[57, '#7db7f5', 'a'], [943, '#f59a7b', 'b']]) {
    parts.push(`<line x1="${x}" y1="96" x2="${x}" y2="504" stroke="#e9efe6" stroke-width="2" opacity="0.5"/>`);
    for (let k = 0; k < 10; k++) {
      const on = k < 8, y = on ? 112 + k * 30 : 504 - (10 - k) * 30 + 14;
      parts.push(`<circle${k === 8 ? ` class="bead9" data-team="${team}"` : ''} cx="${x}" cy="${y}" r="11" fill="${colour}" opacity="${on ? 1 : 0.35}" stroke="#5c3d22" stroke-width="2"/>`);
    }
  }
  parts.push(`<circle class="ball" cx="${fx + fw / 2}" cy="${fy + fh / 2}" r="11" fill="#ffffff" stroke="#0f3a25" stroke-width="2"/>`);
  return `<svg class="table" viewBox="0 0 ${W} ${H}" role="img" aria-label="Un tavolo da calcio balilla visto dall'alto: le due squadre giocano una partita sull'8 a 8 e il segnapunti a pallottoliere segue i gol" xmlns="http://www.w3.org/2000/svg">${parts.join('')}</svg>`;
}

const notes = readFileSync(notesFile, 'utf8');
const apkUrl = `https://github.com/matiz311/FrontEndBalilla/releases/download/v${version}/balilla-${version}.apk`;
// Size and SHA-256 of that APK, from the release (workflow); download.js shows them and refreshes them from the API.
const apkSize = /^\d+$/.test(process.env.APK_SIZE || '') ? process.env.APK_SIZE : '';
const apkSha256 = /^[0-9a-f]{64}$/.test(process.env.APK_SHA256 || '') ? process.env.APK_SHA256 : '';
const fill = text => text.replaceAll('{{VERSION}}', esc(version)).replaceAll('{{APK_URL}}', apkUrl)
  .replaceAll('{{APK_SIZE}}', apkSize).replaceAll('{{APK_SHA256}}', apkSha256);
const html = fill(readFileSync(join(root, 'site/index.html'), 'utf8'))
  .replace('{{TABLE_SVG}}', table()).replace('{{RELEASES}}', releases(notes));
if (/\{\{[A-Z_]+\}\}/.test(html)) throw new Error('segnaposto non sostituito');

rmSync(out, {recursive: true, force: true});
cpSync(join(root, 'site'), out, {recursive: true});
writeFileSync(join(out, 'index.html'), html);
writeFileSync(join(out, '.nojekyll'), '');
// The inner pages (invitation, new device...) only carry the version, the APK link, size and SHA-256 of the latest release.
for (const file of readdirSync(out, {recursive: true}).filter(f => String(f).endsWith('.html') && String(f) !== 'index.html')) {
  const path = join(out, String(file));
  const page = fill(readFileSync(path, 'utf8'));
  if (/\{\{[A-Z_]+\}\}/.test(page)) throw new Error(`segnaposto non sostituito in ${file}`);
  writeFileSync(path, page);
}
console.log(`Sito vetrina ${version} in ${out}`);
