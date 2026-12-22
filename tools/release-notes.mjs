// Release description in the WinNAT-UI format: the CHANGELOG.md section of the version, then the distribution notice
// and the verification block. Fails when the section or its mandatory headings are missing (VERSIONING_POLICY.md).
//   node tools/release-notes.mjs <version> <web|app> <commit> [run URL] [SHA256SUMS.txt]
import {readFileSync} from 'node:fs';

const [version, kind, commit, runUrl, sums] = process.argv.slice(2);
if (!version || !['web', 'app'].includes(kind) || !commit) {
  console.error('Uso: node tools/release-notes.mjs <versione> <web|app> <commit> [url run] [SHA256SUMS.txt]');
  process.exit(2);
}

export function section(markdown, v) {
  const lines = markdown.split('\n');
  const start = lines.findIndex(l => new RegExp(`^## \\[${v.replace(/\./g, '\\.')}\\]`).test(l));
  if (start < 0) return null;
  const end = lines.findIndex((l, i) => i > start && /^## /.test(l));
  return lines.slice(start + 1, end < 0 ? undefined : end).join('\n').trim();
}

const body = section(readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8'), version);
if (!body) { console.error(`Sezione [${version}] assente in CHANGELOG.md`); process.exit(1); }
const patch = !version.endsWith('.0');
const required = patch ? ['### Correzioni', '### Limiti e verifica'] : ['### Sintesi', '### Funzionalità', '### Correzioni', '### Limiti'];
const missing = required.filter(h => !body.split('\n').includes(h));
if (missing.length) { console.error(`Sezioni mancanti per ${version}: ${missing.join(', ')}`); process.exit(1); }

// Links point to the publishing commit, which always contains these documents.
const repo = `https://github.com/matiz311/FrontEndBalilla/blob/${process.env.GITHUB_SHA || commit}`;
const notice = kind === 'app'
  ? `**APP ANDROID FUORI DAL PLAY STORE.** APK firmato con la chiave del progetto Balilla (impronta SHA-256 in \`public/.well-known/assetlinks.json\`), non distribuito né verificato da Google Play. Le app già installate si aggiornano da sole leggendo \`update.json\` dell'ultima release. Per una nuova installazione Android chiede di consentire l'installazione da questa fonte.

Allegati: \`balilla-${version}.apk\`, \`update.json\` (versione, \`versionCode\`, URL, SHA-256 e dimensione dell'APK), \`SHA256SUMS.txt\`, \`BUILD_INFO.json\`.`
  : `**VERSIONE SOLO WEB.** Pacchetto della PWA pubblicata sul pilota Cloudflare. Non contiene un'app da installare.

Allegati: \`frontend-balilla-${version}.tar.gz\` (\`dist/\` e \`functions/\`), \`SHA256SUMS.txt\`, \`BUILD_INFO.json\`.`;

const out = [body, '', '---', notice, '',
  `Note per i giocatori: ${repo}/RELEASE_NOTES.it.md`, `Versioni e pubblicazione: ${repo}/VERSIONING_POLICY.md`,
  `Privacy e condizioni d'uso (bozze): pagine Informazioni dell'app`, '',
  '### Verifica', '', `Commit \`${commit}\`${runUrl ? ` — [esecuzione GitHub Actions](${runUrl})` : ''}.`];
if (sums) out.push('', '```', readFileSync(sums, 'utf8').trim(), '```');
process.stdout.write(out.join('\n') + '\n');
