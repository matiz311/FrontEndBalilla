import {defineConfig} from '@playwright/test';

// End-to-end tests against the real BackendBalilla Worker on local D1 (see docs/LOCAL_DEVELOPMENT.md):
// the Worker must run on http://localhost:8787 with http://localhost:4173 in BALILLA_ORIGINS. Passkeys come from
// Chrome's virtual authenticator (one per browser context = one device).
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 180_000,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:4173',
    channel: process.env.PW_CHANNEL ?? 'chrome',
    headless: true,
    trace: 'off',
  },
  webServer: {
    command: 'npm run build && npx vite preview',
    url: 'http://localhost:4173',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
