import {defineConfig, devices} from '@playwright/test';

// End-to-end tests. The backend is the BackendBalilla Worker on local D1 or the synthetic mock of the public
// contract, listening on BALILLA_BACKEND (default http://localhost:8787); see docs/LOCAL_DEVELOPMENT.md.
// Passkeys come from Chrome's virtual authenticator (one per browser context = one device).
//  - flows: the application served by `vite preview` (4173), or E2E_BASE_URL (for example `wrangler pages dev`);
//  - updates: three builds served by tests/e2e/support/serve-builds.mjs (4174), switched like Pages deployments.
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 180_000,
  workers: 1,
  reporter: [['list']],
  use: {channel: process.env.PW_CHANNEL || undefined, headless: true, trace: 'off'},
  projects: [
    {name: 'flows', testIgnore: /updates\.spec|mobile\.spec/, use: {baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:4173'}},
    {name: 'mobile-android', testMatch: /mobile\.spec/, use: {...devices['Pixel 7'], baseURL: 'http://localhost:4173'}},
    // Safari engine: Playwright's WebKit build, installed in CI (`npx playwright install webkit`), enabled by E2E_WEBKIT=1.
    ...(process.env.E2E_WEBKIT === '1' ? [{name: 'mobile-ios', testMatch: /mobile\.spec/, use: {...devices['iPhone 14'], baseURL: 'http://localhost:4173'}}] : []),
    {name: 'updates', testMatch: /updates\.spec/, use: {baseURL: 'http://localhost:4174'}},
  ],
  webServer: [
    {command: 'npm run build && npx vite preview', url: 'http://localhost:4173', reuseExistingServer: true, timeout: 120_000},
    {command: 'node tests/e2e/support/build-variants.mjs && node tests/e2e/support/serve-builds.mjs', url: 'http://localhost:4174/version.json',
      reuseExistingServer: false, timeout: 180_000},
  ],
});
