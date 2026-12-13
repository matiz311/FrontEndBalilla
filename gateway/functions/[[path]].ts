// Pages Function of the pilot gateway (FrontEndBalilla #25): the pilot website is not public. /v1/* is served by
// functions/v1/[[path]].ts (more specific route) and /.well-known, /sw.js and /robots.txt are static files (_routes.json);
// every other address goes to the project website. Links of the app up to 0.2.6 (/invito, /dispositivo, /condiviso,
// /classifica) land on the matching page; the browser keeps the #token fragment across the redirect.

const SITE = 'https://matiz311.github.io/FrontEndBalilla/';
const PAGES = new Set(['invito', 'dispositivo', 'condiviso', 'classifica']);

export const onRequest: PagesFunction = async ({request}) => {
  const first = new URL(request.url).pathname.split('/').filter(Boolean)[0] ?? '';
  const location = PAGES.has(first) ? `${SITE}${first}/` : SITE;
  return new Response(null, {status: 302, headers: {
    Location: location, 'Cache-Control': 'public, max-age=300', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer',
  }});
};
