// Download buttons of the APK ([data-apk]) on every page of the showcase website.
// The APK of the release is served correctly by GitHub (exact size, attachment, resumable): when a download seems
// stuck it is the phone browser, after the last byte, waiting for the "download anyway?" confirmation or leaving the
// "Download in corso" screen of a tab opened from another app on screen. This script makes that step visible:
//  - it keeps the buttons on the APK of the latest release (public GitHub API), with size and SHA-256;
//  - inside the browser built into another app (WebView), where downloads often never start, it hands the APK to
//    the phone's own browser with an Android intent;
//  - after the tap it says, next to the button, what the browser will ask and what to do if the screen stays on
//    "Download in corso" with the file complete; a second tap does not start a second copy of the file.
(() => {
  const buttons = [...document.querySelectorAll('a[data-apk]')];
  if (!buttons.length) return;
  const ua = navigator.userAgent;
  const android = /Android/i.test(ua);
  // Android WebView of another app (WhatsApp, Telegram, Instagram, Facebook...): "; wv)" in the user agent, or the
  // tokens these apps add. A Custom Tab of Chrome or Brave cannot be told apart from the browser, and needs no intent.
  const webView = android && /; wv\)|FBAN|FBAV|Instagram|Telegram|Line\//.test(ua);
  const apk = {url: buttons[0].href, version: buttons[0].dataset.version || '', size: Number(buttons[0].dataset.size) || 0,
    sha256: buttons[0].dataset.sha256 || ''};
  // Megabytes as Android browsers count them (10^6 bytes): 1 decimal on the button, 2 as on the download screen.
  const mb = (size, digits = 1) => (size / 1e6).toFixed(digits).replace('.', ',') + ' MB';
  const name = () => apk.url.split('/').pop();
  let started = 0;

  function meta() {
    const parts = [`Versione ${apk.version}`];
    if (apk.size) parts.push(mb(apk.size));
    parts.push('gratis');
    return parts.join(', ');
  }

  function render() {
    for (const a of buttons) {
      a.href = webView ? intent(apk.url) : apk.url;
      const small = a.querySelector('[data-apk-meta]');
      if (small && apk.version) small.textContent = meta();
    }
  }

  // Opens the APK in the phone's default browser; where intents are not handled the link itself is the fallback.
  function intent(url) {
    const u = new URL(url);
    return `intent://${u.host}${u.pathname}#Intent;scheme=https;action=android.intent.action.VIEW;` +
      `category=android.intent.category.BROWSABLE;S.browser_fallback_url=${encodeURIComponent(url)};end`;
  }

  function panel(a) {
    let box = a.parentElement.querySelector('.dl-help');
    if (box) return box;
    box = document.createElement('div');
    box.className = 'dl-help';
    box.setAttribute('role', 'status');
    box.tabIndex = -1;
    a.insertAdjacentElement('afterend', box);
    return box;
  }

  function el(tag, text, cls) {
    const e = document.createElement(tag);
    if (text) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  }

  function help(a) {
    const box = panel(a);
    box.replaceChildren();
    const size = apk.size ? mb(apk.size, 2) : 'la dimensione indicata';
    box.append(el('p', webView
      ? `Il download continua nel browser del telefono: ${name()}${apk.size ? `, ${size}` : ''}.`
      : `Download avviato: ${name()}${apk.size ? `, ${size}` : ''}.`, 'dl-title'));
    const steps = el('ol');
    steps.append(
      el('li', 'Se il browser avvisa che il file può essere dannoso, tocca «Scarica comunque»: è normale per ogni app fuori dal Play Store.'),
      el('li', `Quando il download arriva a ${size}, tocca «Apri» (nella notifica o nella barra del browser), poi «Installa».`),
      el('li', `Se la schermata resta su «Download in corso» anche a ${size} su ${size}, il file è già completo: chiudila con la X e apri ${name()} da File › Download.`),
    );
    box.append(steps);
    const again = el('a', 'Scarica di nuovo');
    again.href = a.href;
    again.addEventListener('click', () => { started = Date.now(); });
    const row = el('p', '', 'dl-again');
    row.append('Non è partito niente? ', again);
    box.append(row);
    if (apk.sha256) {
      const check = el('details');
      check.append(el('summary', 'Codice SHA-256 del file'), el('code', apk.sha256));
      box.append(check);
    }
    return box;
  }

  for (const a of buttons) {
    a.addEventListener('click', event => {
      if (!android) return;
      // A second tap in the next minute would save "balilla-x.y.z (1).apk": show the help instead.
      if (started && Date.now() - started < 60000) { event.preventDefault(); help(a).focus(); return; }
      started = Date.now();
      setTimeout(() => help(a), 0);
    });
  }

  render();
  fetch('https://api.github.com/repos/matiz311/FrontEndBalilla/releases/latest', {headers: {Accept: 'application/vnd.github+json'}})
    .then(r => r.ok ? r.json() : null).then(release => {
      const asset = release && (release.assets || []).find(x => /\.apk$/.test(x.name));
      if (!asset || !/^https:\/\/github\.com\/matiz311\/FrontEndBalilla\/releases\/download\//.test(asset.browser_download_url)) return;
      apk.url = asset.browser_download_url;
      apk.version = String(release.tag_name || '').replace(/^v/, '');
      apk.size = asset.size || 0;
      apk.sha256 = /^sha256:[0-9a-f]{64}$/.test(asset.digest || '') ? asset.digest.slice(7) : '';
      render();
    }).catch(() => { /* offline or rate limited: keep the link of the version the page was built with */ });
})();
