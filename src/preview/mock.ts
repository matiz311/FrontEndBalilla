// Isolated PR previews: the app talks to the synthetic mock in this tab instead of /v1. Included only in builds with
// VITE_BALILLA_PREVIEW=1 (the production build tree-shakes it away; CI checks the bundle). No data leaves the browser.
// @ts-expect-error plain ESM module shared with the Node mock server
import {createMockBackend} from '../../mock/core.mjs';
import contract from '../../contract/v1.json';

export function install(): void {
  const handle = createMockBackend({contract}) as (r: Request) => Promise<Response>;
  const original = globalThis.fetch.bind(globalThis);
  globalThis.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    if (url.origin === location.origin && (url.pathname === '/v1' || url.pathname.startsWith('/v1/'))) return handle(request);
    return original(input, init);
  };
}
