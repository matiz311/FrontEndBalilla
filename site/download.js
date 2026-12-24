// Download buttons of the APK ([data-apk]) on every page. They follow the latest GitHub release and, on Android, say
// what comes after the tap: GitHub serves the file correctly, but the phone browser can stop on "Download in corso"
// with the file complete, or wait for the "download anyway" confirmation.
(() => {
  const RELEASE = 'https://github.com/matiz311/FrontEndBalilla/releases/download/';
  const buttons = [...document.querySelectorAll('a[data-apk]')], ua = navigator.userAgent;
  if (!buttons.length) return;
  // Browser built into another app (WebView): downloads often never start there.
  const inApp = /; wv\)|FBAN|FBAV|Instagram|Telegram|Line\//.test(ua);
  let size = '', last = 0;

  // Without the API (offline, rate limited) the buttons keep the APK of the version this page was built with.
  fetch('https://api.github.com/repos/matiz311/FrontEndBalilla/releases/latest', {headers: {Accept: 'application/vnd.github+json'}})
    .then(r => r.ok ? r.json() : null).then(release => {
      const apk = release && (release.assets || []).find(a => /\.apk$/.test(a.name));
      if (!apk || !apk.browser_download_url.startsWith(RELEASE)) return;
      size = `${(apk.size / 1e6).toFixed(1).replace('.', ',')} MB`;  // 10^6 bytes, as Android browsers count them
      for (const a of buttons) a.href = apk.browser_download_url;
      for (const e of document.querySelectorAll('[data-apk-meta]')) e.textContent = `Versione ${String(release.tag_name || '').replace(/^v/, '')}, ${size}, gratis`;
    }).catch(() => {});

  const el = (tag, ...children) => { const e = document.createElement(tag); e.append(...children); return e; };
  const link = (text, href) => { const a = el('a', text); a.href = href; return a; };
  // Hands the APK to the phone's own browser. Not every app follows an intent, so it is an extra link, never the button.
  const inBrowser = url => `intent://${url.slice('https://'.length)}#Intent;scheme=https;action=android.intent.action.VIEW;` +
    `category=android.intent.category.BROWSABLE;S.browser_fallback_url=${encodeURIComponent(url)};end`;

  function help(button) {
    const after = button.nextElementSibling?.matches('[data-apk-meta]') ? button.nextElementSibling : button;
    let box = after.nextElementSibling;
    if (!box?.matches('.download-help')) {
      box = el('div');
      box.className = 'download-help';
      box.tabIndex = -1;
      box.setAttribute('role', 'status');
      after.after(box);
    }
    const url = button.href, file = url.split('/').pop();
    const retry = el('p', 'Non parte?', link('Scarica di nuovo', url));
    retry.className = 'retry';
    if (inApp) retry.append(link('Apri nel browser', inBrowser(url)));
    box.replaceChildren(
      el('p', el('b', `${file}${size && `, ${size}`}`)),
      el('ol',
        el('li', 'Se il browser avvisa che il file può essere dannoso, tocca «Scarica comunque». Succede con le app fuori dal Play Store.'),
        el('li', 'Alla fine tocca «Apri», poi «Installa».'),
        el('li', 'Se resta su «Download in corso» con il file completo, chiudi la schermata e apri il file dalla cartella Download.')),
      retry);
    return box;
  }

  if (/Android/i.test(ua)) for (const button of buttons) button.addEventListener('click', e => {
    // A second tap within a minute would save a second copy: it goes back to the help, which has its own link.
    if (Date.now() - last < 60000) { e.preventDefault(); help(button).focus(); return; }
    last = Date.now();
    setTimeout(() => help(button));
  });
})();
