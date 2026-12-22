// Static server for the update tests: serves one of the dist-e2e/<name> builds, switchable at runtime as a new
// deployment (or a rollback) would be on Pages, and forwards /v1 to the backend like the Pages Function.
// Test-only: POST /__e2e/deploy?build=<name>. Never part of the application.
import {createReadStream, existsSync, statSync} from 'node:fs';
import {createServer, request as httpRequest} from 'node:http';
import {extname, join, normalize} from 'node:path';

const port = Number(process.env.PORT ?? 4174);
const backend = new URL(process.env.BALILLA_BACKEND ?? 'http://localhost:8787');
const root = join(process.cwd(), 'dist-e2e');
let current = process.env.BUILD ?? 'a';
const types = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml'};

createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);
  if (url.pathname === '/__e2e/deploy' && req.method === 'POST') {
    const build = url.searchParams.get('build');
    if (!build || !existsSync(join(root, build))) { res.writeHead(400).end(); return; }
    current = build; res.writeHead(204).end(); return;
  }
  if (url.pathname === '/v1' || url.pathname.startsWith('/v1/')) {
    const upstream = httpRequest({host: backend.hostname, port: backend.port, path: req.url, method: req.method,
      headers: {...req.headers, host: `localhost:${backend.port}`}}, up => { res.writeHead(up.statusCode, up.headers); up.pipe(res); });
    upstream.on('error', () => res.writeHead(502).end());
    req.pipe(upstream);
    return;
  }
  const dir = join(root, current);
  let file = normalize(join(dir, decodeURIComponent(url.pathname)));
  if (!file.startsWith(dir)) { res.writeHead(403).end(); return; }
  if (!existsSync(file) || statSync(file).isDirectory()) {
    if (url.pathname.startsWith('/assets/')) { res.writeHead(404).end(); return; }  // a removed asset, as on Pages
    file = join(dir, 'index.html');                                                  // SPA fallback
  }
  const noCache = /\.(html)$/.test(file) || url.pathname === '/sw.js';
  res.writeHead(200, {'Content-Type': types[extname(file)] ?? 'application/octet-stream', Vary: 'Origin, Accept-Encoding',
    'Cache-Control': url.pathname === '/version.json' ? 'no-store' : noCache ? 'no-cache' : 'public, max-age=31536000, immutable'});
  createReadStream(file).pipe(res);
}).listen(port, '127.0.0.1');
