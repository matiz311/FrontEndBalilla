import {execSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import type {Plugin} from 'vite';

// Release metadata of one build. Everything here is public: it is served as /version.json and embedded in sw.js.
export interface ReleaseMeta {
  version: string;            // SemVer of package.json (or BALILLA_APP_VERSION)
  buildId: string;            // unique per build: identifies rollbacks too, whatever the SemVer
  builtAt: number;
  commit: string | null;
  api: string;                // /v1 contract the build speaks
  compatibleBackend: string;  // informative range, checked by the release procedure
  minimumVersion: string;     // installed builds below it must update (mandatory update)
  mandatoryReason: string | null;
  changelog: Array<{version: string; date: string | null; items: string[]}>;
}

const SEMVER = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

function commit(root: string): string | null {
  const fromEnv = process.env.GITHUB_SHA ?? process.env.CF_PAGES_COMMIT_SHA;
  if (fromEnv) return fromEnv.slice(0, 12);
  try { return execSync('git rev-parse --short=12 HEAD', {cwd: root, stdio: ['ignore', 'pipe', 'ignore']}).toString().trim(); } catch { return null; }
}

/** Public changelog: "## x.y.z — date" sections of RELEASE_NOTES.it.md with their "- " items (max 5 releases). */
export function parseChangelog(markdown: string): ReleaseMeta['changelog'] {
  const out: ReleaseMeta['changelog'] = [];
  let current: ReleaseMeta['changelog'][number] | null = null;
  for (const line of markdown.split('\n')) {
    const h = /^##\s+\[?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)\]?(?:\s+[—-]\s+(.+))?\s*$/.exec(line);
    if (h) { current = {version: h[1]!, date: h[2]?.trim() ?? null, items: []}; out.push(current); continue; }
    if (/^##\s/.test(line)) { current = null; continue; }
    const item = /^[-*]\s+(.+)$/.exec(line);
    if (item && current) current.items.push(item[1]!.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/`/g, ''));
  }
  return out.slice(0, 5);
}

export function releaseMeta(root: string): ReleaseMeta {
  const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')) as {version: string};
  const cfg = JSON.parse(readFileSync(resolve(root, 'release/release.json'), 'utf8')) as Pick<ReleaseMeta, 'api' | 'compatibleBackend' | 'minimumVersion' | 'mandatoryReason'>;
  const version = process.env.BALILLA_APP_VERSION ?? pkg.version;
  const minimumVersion = process.env.BALILLA_MINIMUM_VERSION ?? cfg.minimumVersion;
  if (!SEMVER.test(version) || !SEMVER.test(minimumVersion)) throw new Error('invalid SemVer in release metadata');
  const builtAt = Number(process.env.BALILLA_BUILT_AT ?? Date.now());
  const sha = commit(root);
  const buildId = process.env.BALILLA_BUILD_ID ??
    `${version}+${sha ?? 'local'}.${createHash('sha256').update(`${version}|${sha}|${builtAt}`).digest('hex').slice(0, 8)}`;
  if (!/^[0-9A-Za-z.+_-]{1,80}$/.test(buildId)) throw new Error('invalid build id');
  return {
    version, buildId, builtAt, commit: sha, api: cfg.api, compatibleBackend: cfg.compatibleBackend, minimumVersion,
    mandatoryReason: process.env.BALILLA_MANDATORY_REASON ?? cfg.mandatoryReason,
    changelog: parseChangelog(readFileSync(resolve(root, 'RELEASE_NOTES.it.md'), 'utf8')),
  };
}

/** Defines the build constants, emits /version.json and /sw.js with the precache list of this build. */
export function release(root: string): Plugin {
  const meta = releaseMeta(root);
  return {
    name: 'balilla-release',
    config: () => ({
      define: {
        __APP_VERSION__: JSON.stringify(meta.version),
        __BUILD_ID__: JSON.stringify(meta.buildId),
        __BUILT_AT__: JSON.stringify(meta.builtAt),
        __API_VERSION__: JSON.stringify(meta.api),
      },
    }),
    configureServer(server) {
      // Development: /version.json describes the dev build, no service worker.
      server.middlewares.use('/version.json', (_req, res) => {
        res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store');
        res.end(JSON.stringify(meta));
      });
    },
    generateBundle(_options, bundle) {
      const assets = Object.keys(bundle).filter(f => f.startsWith('assets/')).map(f => `/${f}`);
      const precache = ['/', ...assets, '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png',
        '/icons/icon-maskable-512.png', '/icons/apple-touch-icon.png'];
      const template = readFileSync(resolve(root, 'src/sw/sw-template.js'), 'utf8');
      const swMeta = {version: meta.version, buildId: meta.buildId, precache};
      this.emitFile({type: 'asset', fileName: 'sw.js', source: template.replace('/*__BALILLA_META__*/null', JSON.stringify(swMeta))});
      this.emitFile({type: 'asset', fileName: 'version.json', source: JSON.stringify(meta, null, 2) + '\n'});
    },
  };
}
