// Pages that receive a link meant for the app (invitation, new device). The token travels in the URL fragment, which
// the browser never sends to the server: the page removes it from the address bar and keeps it in memory.
// "Apri in Balilla" hands it to the app with an Android intent (balilla://<host>?t=<token>); when the app is missing,
// Android comes back to this page with ?app=0 and the page explains how to install it.
(() => {
  const body = document.body, kind = body.dataset.kind, host = body.dataset.host;
  const TOKEN = /^(pairing|transfer|share)\.[A-Za-z0-9_-]{42}[AEIMQUYcgkosw048]$/;
  let raw = location.hash.slice(1);
  try { raw = decodeURIComponent(raw); } catch { /* keep it as it is */ }
  const m = TOKEN.exec(raw.trim()), token = m && m[1] === kind ? m[0] : null;
  const noApp = new URLSearchParams(location.search).get('app') === '0';
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  const android = /Android/i.test(navigator.userAgent);
  body.classList.toggle('has-token', !!token);
  body.classList.toggle('android', android);
  body.classList.toggle('no-app', noApp);

  // The download buttons of the APK are handled by download.js.

  if (!token) return;
  const deep = `balilla://${host}?t=${encodeURIComponent(token)}`;
  const fallback = `${location.origin}${location.pathname}?app=0#${token}`;
  const intent = `intent://${host}?t=${encodeURIComponent(token)}#Intent;scheme=balilla;package=io.github.matiz311.balilla;` +
    `S.browser_fallback_url=${encodeURIComponent(fallback)};end`;
  document.querySelectorAll('[data-open-app]').forEach(a => { a.href = android ? intent : deep; });
  // First visit on Android: try to open the app at once. A browser may ask first or ignore it; the button stays.
  if (android && !noApp) setTimeout(() => { location.href = intent; }, 200);
})();
