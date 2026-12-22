import {expect, test, type Page} from '@playwright/test';
import {alias, contractViolations, createMatch, device, signup} from './helpers';

// Phone emulation: Pixel 7 on Chromium (passkeys through the virtual authenticator) and, in CI, iPhone 14 on WebKit
// (Safari engine, public screens only: Playwright has no virtual authenticator for WebKit).
// Emulation does not replace docs/HUMAN_TESTING.md on real phones.
test.afterEach(() => { expect(contractViolations.splice(0)).toEqual([]); });

/** No horizontal scrolling and touch targets of at least 44×44 CSS px (inline text links excluded, WCAG 2.5.8). */
async function layoutProblems(page: Page, name: string): Promise<string[]> {
  return page.evaluate(screen => {
    const out: string[] = [];
    const doc = document.documentElement;
    if (doc.scrollWidth > doc.clientWidth + 1) out.push(`${screen}: horizontal overflow ${doc.scrollWidth} > ${doc.clientWidth}`);
    const targets = document.querySelectorAll<HTMLElement>('button, [role=tab], .tabbar a, a.back, a.item, summary, label.check, input:not([type=checkbox]):not([type=radio]):not(.sr-only), textarea, select');
    for (const el of targets) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') continue;
      if (r.height < 43.5 || r.width < 43.5) out.push(`${screen}: ${el.tagName.toLowerCase()} "${(el.textContent ?? '').trim().slice(0, 30)}" ${Math.round(r.width)}×${Math.round(r.height)}`);
    }
    return out;
  }, name);
}

test('layout e bersagli tattili sulle schermate pubbliche', async ({page}) => {
  const found: string[] = [];
  for (const [path, name] of [['/', 'accesso'], ['/info', 'informazioni'], ['/privacy', 'privacy'], ['/condizioni', 'condizioni'], ['/condiviso', 'link'], ['/dispositivo', 'dispositivo']] as const) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    found.push(...await layoutProblems(page, name));
  }
  await page.goto('/');
  await page.getByRole('tab', {name: 'Crea account'}).click();
  found.push(...await layoutProblems(page, 'registrazione'));
  expect(found).toEqual([]);
});

test('layout e bersagli tattili sulle schermate con accesso', async ({browser, browserName}, info) => {
  test.skip(browserName !== 'chromium', 'Passkey virtuali solo su Chromium');
  const page = await device(browser, info.project.use);
  const found: string[] = [];
  await signup(page, alias('mob'));
  found.push(...await layoutProblems(page, 'gioca'));
  await createMatch(page, '2v2');
  await page.getByRole('button', {name: 'Mostra QR di invito'}).first().click();
  await expect(page.getByRole('img', {name: /QR di invito/}).first()).toBeVisible();
  found.push(...await layoutProblems(page, 'partita'));
  for (const tab of ['Storico', 'Classifica', 'Profilo']) {
    await page.getByRole('link', {name: tab}).click();
    await page.waitForLoadState('networkidle');
    found.push(...await layoutProblems(page, tab.toLowerCase()));
  }
  await page.getByRole('button', {name: 'Modifica profilo'}).click();
  found.push(...await layoutProblems(page, 'modifica profilo'));
  await page.getByRole('button', {name: 'Annulla', exact: true}).click();
  await page.getByRole('link', {name: 'Shop', exact: true}).click();
  found.push(...await layoutProblems(page, 'shop'));
  await page.getByRole('button', {name: 'Accento'}).click();
  found.push(...await layoutProblems(page, 'shop, tavolozze'));
  await page.getByRole('link', {name: 'Gioca'}).click();
  await page.getByRole('link', {name: /^Amichevole/}).click();
  await page.getByRole('button', {name: 'Doppio'}).click();
  found.push(...await layoutProblems(page, 'amichevole'));
  await page.getByRole('button', {name: 'Inizia l’amichevole'}).click();
  found.push(...await layoutProblems(page, 'segnapunti a due lati'));
  await page.getByRole('link', {name: 'Indietro'}).click();
  await page.getByRole('link', {name: 'Profilo'}).click();
  // The bottom navigation must not cover the last control of a long page.
  const last = page.getByRole('button', {name: 'Esci'});
  await last.scrollIntoViewIfNeeded();
  const [btn, bar] = await Promise.all([last.boundingBox(), page.locator('.tabbar').boundingBox()]);
  expect(btn!.y + btn!.height).toBeLessThanOrEqual(bar!.y);
  expect(found).toEqual([]);
});

test('installabilità della PWA (Chromium)', async ({page, browserName}) => {
  test.skip(browserName !== 'chromium', 'Controllo di installabilità di Chrome');
  await page.goto('/info');
  await page.waitForFunction(async () => !!(await navigator.serviceWorker.ready).active);
  const cdp = await page.context().newCDPSession(page);
  const {installabilityErrors} = await cdp.send('Page.getInstallabilityErrors');
  // Playwright contexts are incognito-like: "in-incognito" concerns the test browser, not the app.
  expect(installabilityErrors.filter(e => e.errorId !== 'in-incognito')).toEqual([]);
  const manifest = await (await page.request.get('/manifest.webmanifest')).json();
  expect(manifest).toMatchObject({display: 'standalone', start_url: '/gioca', scope: '/', lang: 'it'});
  expect(manifest.icons.map((i: {purpose: string}) => i.purpose)).toEqual(expect.arrayContaining(['any', 'maskable']));
});

test('service worker e avvio offline della shell', async ({page, context, browserName}) => {
  await page.goto('/info');
  await page.waitForFunction(async () => !!(await navigator.serviceWorker.ready).active);
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  const cached = await page.evaluate(async () => {
    const out: string[] = [];
    for (const n of await caches.keys()) for (const r of await (await caches.open(n)).keys()) out.push(new URL(r.url).pathname);
    return out;
  });
  expect(cached).toContain('/');
  expect(cached.some(p => p.startsWith('/v1') || p === '/version.json')).toBe(false);
  // Playwright's WebKit fails page.goto while offline ("WebKit encountered an internal error", CI run 48189389566)
  // before the service worker answers: offline start on Safari is covered by checks 11 and 21 of HUMAN_TESTING.md.
  if (browserName === 'webkit') return;
  await context.setOffline(true);
  await page.goto('/classifica');
  await expect(page.getByText('Sei offline.')).toBeVisible();
  await expect(page.getByRole('heading', {name: 'Accedi a Balilla'})).toBeVisible();
  await context.setOffline(false);
});
