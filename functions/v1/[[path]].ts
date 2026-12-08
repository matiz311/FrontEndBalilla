// Pages Function: the only public entry for /v1/*. It forwards the request unchanged (method, path, query, headers and
// body) to the internal BackendBalilla Worker through the BACKEND Service Binding and returns its response unchanged,
// Cache-Control: no-store included. The original request keeps the CF-Connecting-IP set by Cloudflare at the edge,
// which the Worker uses for rate limiting. Preview deployments have no binding and answer 503.

interface Env {BACKEND?: Fetcher}

export const onRequest: PagesFunction<Env> = async ({request, env}) => {
  if (!env.BACKEND) {
    return new Response(JSON.stringify({error: {code: 'service_unavailable'}}), {
      status: 503,
      headers: {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'},
    });
  }
  const forwarded = new Request(request);
  forwarded.headers.delete('cookie'); // the API uses bearer tokens only
  return env.BACKEND.fetch(forwarded);
};
