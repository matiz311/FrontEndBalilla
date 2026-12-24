// Home: latest release on the download buttons and the rods that follow the pointer.
(() => {
  // Latest release from the GitHub API (public, no credentials). Without the API the buttons keep the APK of the
  // version this page was built with.
  fetch('https://api.github.com/repos/matiz311/FrontEndBalilla/releases/latest', {headers: {Accept: 'application/vnd.github+json'}})
    .then(r => r.ok ? r.json() : null).then(release => {
      const apk = release && (release.assets || []).find(a => /\.apk$/.test(a.name));
      if (!apk || !/^https:\/\/github\.com\/matiz311\/FrontEndBalilla\/releases\/download\//.test(apk.browser_download_url)) return;
      const version = String(release.tag_name || '').replace(/^v/, '');
      for (const a of document.querySelectorAll('[data-apk]')) a.href = apk.browser_download_url;
      for (const e of document.querySelectorAll('[data-apk-meta]')) e.textContent = `Versione ${version}, ${(apk.size / 1048576).toFixed(1).replace('.', ',')} MB, gratis`;
    }).catch(() => { /* offline or rate limited: keep the built link */ });

  const scene = document.querySelector('.scene');
  if (!scene || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // The mouse moves the rods from anywhere on the page, a finger only while it is on the table.
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' && !scene.contains(e.target)) return;
    scene.style.setProperty('--slide', Math.max(-1, Math.min(1, e.clientX / innerWidth * 2 - 1)).toFixed(3));
  }, {passive: true});
})();
