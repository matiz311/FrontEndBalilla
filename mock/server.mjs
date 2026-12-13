// Synthetic /v1 backend for local development and public CI: `npm run mock` (http://localhost:8787).
// See mock/core.mjs for its limits. Listens on 127.0.0.1 only.
import {readFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {createMockBackend} from './core.mjs';

const contract = JSON.parse(readFileSync(new URL('../contract/v1.json', import.meta.url), 'utf8'));
const port = Number(process.env.PORT ?? 8787);
const handle = createMockBackend({contract, rpId: process.env.BALILLA_RP_ID ?? 'localhost'});

createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const body = chunks.length ? Buffer.concat(chunks) : undefined;
  const request = new Request(`http://localhost:${port}${req.url}`, {method: req.method, headers: req.headers,
    body: ['GET', 'HEAD'].includes(req.method) ? undefined : body});
  const response = await handle(request);
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
}).listen(port, '127.0.0.1', () => console.log(`Balilla synthetic mock on http://localhost:${port} (no real data, no signature checks)`));
