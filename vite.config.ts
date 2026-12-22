import {defineConfig} from 'vitest/config';
import preact from '@preact/preset-vite';
import {release} from './tools/release-plugin';

// In development the PWA calls relative /v1 paths, as on the pilot. Vite forwards them to the local Worker,
// so the browser sends the PWA origin (http://localhost:5173), which must be listed in BALILLA_ORIGINS.
const backend = process.env.BALILLA_BACKEND ?? 'http://localhost:8787';

export default defineConfig({
  plugins: [preact(), release(import.meta.dirname)],
  server: {port: 5173, strictPort: true, proxy: {'/v1': {target: backend, changeOrigin: false}}},
  preview: {port: 4173, strictPort: true, proxy: {'/v1': {target: backend, changeOrigin: false}}},
  build: {target: 'es2022', sourcemap: false},
  test: {include: ['tests/unit/**/*.test.ts'], environment: 'node', setupFiles: ['vitest.setup.ts']},
});
