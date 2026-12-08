// Balilla service worker, generated at build time (tools/release-plugin.ts) with the metadata and the precache list of
// ONE build. Stable URL /sw.js; each build is a byte-different script, so registration.update() finds new releases.
//
// - Install precaches the shell and every asset of the build into balilla-<buildId>. It never activates by itself:
//   the page sends SKIP_WAITING when the user accepts the update and no critical operation is running.
// - While active, navigations get the shell of THIS build, so shell and assets of different releases never mix.
// - /v1, /version.json and /sw.js always go to the network and are never stored (API answers are private, no-store).
// - Activation keeps the current and the previous build caches (pages still open on the previous release can load
//   their lazy chunks) and deletes older balilla-* caches only, never caches of other applications.
const META = /*__BALILLA_META__*/null;
const PREFIX = 'balilla-';
const CACHE = PREFIX + META.buildId;
const STATE = PREFIX + 'state';

const OFFLINE = `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline · Balilla</title><style>body{font:1rem/1.5 system-ui,sans-serif;max-width:32rem;margin:3rem auto;padding:0 1rem}button{font:inherit;min-height:48px;width:100%}</style></head><body><h1>Sei offline</h1><p>Balilla ha bisogno della rete per accedere, giocare e firmare le partite. Riprova quando la connessione torna disponibile.</p><button onclick="location.reload()">Riprova</button></body></html>`;

const bypass = url => url.origin !== self.location.origin || url.pathname === '/v1' || url.pathname.startsWith('/v1/') ||
  url.pathname === '/version.json' || url.pathname === '/sw.js';

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(META.precache.map(path => new Request(path, {cache: 'reload'})))));
});

self.addEventListener('message', event => {
  const data = event.data;
  if (data?.type === 'SKIP_WAITING') self.skipWaiting();
  if (data?.type === 'GET_META' && event.ports[0]) event.ports[0].postMessage({version: META.version, buildId: META.buildId});
});

async function readState() {
  const res = await (await caches.open(STATE)).match('/__state');
  return res ? res.json() : {current: null, previous: null};
}

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const state = await readState();
    const previous = state.current && state.current !== CACHE ? state.current : state.previous;
    await (await caches.open(STATE)).put('/__state', new Response(JSON.stringify({current: CACHE, previous})));
    const keep = new Set([CACHE, previous, STATE]);
    for (const name of await caches.keys()) if (name.startsWith(PREFIX) && !keep.has(name)) await caches.delete(name);
    await self.clients.claim();
  })());
});

// ignoreVary: precache requests carry no Origin header while module scripts and fonts do, so a "Vary: Origin" or
// "Vary: Accept-Encoding" answer would otherwise never match offline. Build assets are immutable and hashed.
const MATCH = {ignoreVary: true};

async function fromAnyBuild(request) {
  const own = await (await caches.open(CACHE)).match(request, MATCH);
  if (own) return own;
  for (const name of await caches.keys()) {
    if (!name.startsWith(PREFIX) || name === STATE) continue;
    const hit = await (await caches.open(name)).match(request, MATCH);
    if (hit) return hit;
  }
  return null;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (bypass(url)) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const shell = await (await caches.open(CACHE)).match('/', MATCH);
      if (shell) return shell;
      try { return await fetch(request); } catch {
        return new Response(OFFLINE, {headers: {'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store'}});
      }
    })());
    return;
  }

  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/') || url.pathname === '/manifest.webmanifest') {
    event.respondWith((async () => (await fromAnyBuild(request)) ?? fetch(request))());
  }
});
