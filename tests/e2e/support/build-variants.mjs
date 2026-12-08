// Builds the variants used by the update tests into dist-e2e/<name>: two releases (a, b) and a mandatory one (c).
// Each variant has its own version and build id, like two deployments of Pages.
import {execFileSync} from 'node:child_process';

const variants = {
  a: {BALILLA_APP_VERSION: '0.1.0', BALILLA_BUILD_ID: '0.1.0+e2e.a'},
  b: {BALILLA_APP_VERSION: '0.1.1', BALILLA_BUILD_ID: '0.1.1+e2e.b'},
  c: {BALILLA_APP_VERSION: '0.2.0', BALILLA_BUILD_ID: '0.2.0+e2e.c', BALILLA_MINIMUM_VERSION: '0.2.0',
    BALILLA_MANDATORY_REASON: 'Il servizio è stato aggiornato e richiede questa versione.'},
};
for (const [name, env] of Object.entries(variants)) {
  execFileSync('npx', ['vite', 'build', '--outDir', `dist-e2e/${name}`, '--emptyOutDir', '--logLevel', 'warn'], {
    stdio: 'inherit', env: {...process.env, ...env},
  });
}
