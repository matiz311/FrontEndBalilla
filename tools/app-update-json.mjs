// Writes update.json of an Android release: the release metadata of the build (dist/version.json) plus the APK to
// install (URL, SHA-256, size) and its versionCode. Validated by src/native/update-info.ts in the app.
//   node tools/app-update-json.mjs <file.apk> <download URL> <dist/version.json>
import {createHash} from 'node:crypto';
import {readFileSync, statSync} from 'node:fs';

const [apkPath, url, versionPath] = process.argv.slice(2);
if (!apkPath || !url || !versionPath) { console.error('Uso: node tools/app-update-json.mjs <file.apk> <url> <version.json>'); process.exit(2); }
const info = JSON.parse(readFileSync(versionPath, 'utf8'));
const m = /^(\d+)\.(\d+)\.(\d+)/.exec(info.version);
if (!m || Number(m[2]) > 99 || Number(m[3]) > 99) throw new Error(`versione non valida: ${info.version}`);
const versionCode = Number(m[1]) * 10000 + Number(m[2]) * 100 + Number(m[3]);
const bytes = readFileSync(apkPath);
const update = {
  schema: 1, ...info, versionCode,
  apk: {url, sha256: createHash('sha256').update(bytes).digest('hex'), size: statSync(apkPath).size},
};
process.stdout.write(JSON.stringify(update, null, 2) + '\n');
