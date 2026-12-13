// Builds the bundle of the pilot gateway (FrontEndBalilla #25) for `wrangler pages deploy public`, run inside <out>:
// the API function (/v1), the redirect of every other address to the project website, assetlinks.json for passkeys
// and the service worker that removes the old web app. No web app is published.
//   node tools/gateway-build.mjs <out> [build id]
import {cpSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';

const [out, buildId = 'local'] = process.argv.slice(2);
if (!out) throw new Error('Uso: node tools/gateway-build.mjs <out> [build id]');
const root = new URL('..', import.meta.url).pathname;
rmSync(out, {recursive: true, force: true});
cpSync(join(root, 'gateway/public'), join(out, 'public'), {recursive: true});
mkdirSync(join(out, 'public/.well-known'), {recursive: true});
const links = readFileSync(join(root, 'public/.well-known/assetlinks.json'), 'utf8');
JSON.parse(links);
writeFileSync(join(out, 'public/.well-known/assetlinks.json'), links);
writeFileSync(join(out, 'public/.well-known/balilla-gateway.json'), JSON.stringify({buildId}) + '\n');
mkdirSync(join(out, 'functions/v1'), {recursive: true});
cpSync(join(root, 'functions/v1/[[path]].ts'), join(out, 'functions/v1/[[path]].ts'));
cpSync(join(root, 'gateway/functions/[[path]].ts'), join(out, 'functions/[[path]].ts'));
const toml = readFileSync(join(root, 'wrangler.pages.example.toml'), 'utf8').replace('pages_build_output_dir = "dist"', 'pages_build_output_dir = "public"');
writeFileSync(join(out, 'wrangler.pages.example.toml'), toml);
console.log(`Gateway del pilota ${buildId} in ${out}`);
