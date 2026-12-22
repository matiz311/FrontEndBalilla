import {expect, test, type Page} from '@playwright/test';
import {alias, createMatch, device, identityWindow, signup} from './helpers';
import {contractViolations} from './helpers';

test.afterEach(() => { expect(contractViolations.splice(0)).toEqual([]); });

// Two builds A (0.1.0) and B (0.1.1) and a mandatory C (0.2.0, minimum 0.2.0) are switched on the server like
// Pages deployments and rollbacks. Each test starts on A with a fresh browser context.

const deploy = async (page: Page, build: 'a' | 'b' | 'c') => {
  const res = await page.request.post(`/__e2e/deploy?build=${build}`);
  expect(res.status()).toBe(204);
};

const installedBuild = (page: Page) => page.locator('dt:text-is("Installata") + dd');

async function installA(page: Page) {
  await deploy(page, 'a');
  await page.goto('/info');
  await page.waitForFunction(async () => !!(await navigator.serviceWorker.ready).active);
  await page.reload();                                   // now controlled by the A worker
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await expect(installedBuild(page)).toContainText('0.1.0+e2e.a');
}

const checkNow = (page: Page) => page.getByRole('button', {name: 'Controlla aggiornamenti'}).click();
const banner = (page: Page) => page.locator('.update-banner');

/** Contents of Cache Storage, localStorage, sessionStorage and IndexedDB names of the page. */
const storage = (page: Page) => page.evaluate(async () => {
  const cached: string[] = [];
  for (const name of await caches.keys()) for (const r of await (await caches.open(name)).keys()) cached.push(`${name} ${new URL(r.url).pathname}`);
  const dbs = 'databases' in indexedDB ? (await indexedDB.databases()).map(d => d.name) : [];
  return {cached, local: {...localStorage}, session: {...sessionStorage}, dbs};
});

test.beforeEach(async ({page}) => { await deploy(page, 'a'); });

test('A → B: rilevamento, «Più tardi», «Aggiorna ora», un solo ricaricamento, cache per versione', async ({page}) => {
  await installA(page);
  await deploy(page, 'b');
  await checkNow(page);
  await expect(banner(page)).toContainText('Aggiornamento disponibile');
  await expect(banner(page)).toContainText('versione 0.1.1');
  await expect(page.getByText("Versione 0.1.1 pronta per l'installazione.")).toBeVisible();

  await banner(page).getByRole('button', {name: 'Più tardi'}).click();
  await expect(banner(page)).toHaveCount(0);
  await expect(installedBuild(page)).toContainText('0.1.0+e2e.a');

  let navigations = 0;
  page.on('framenavigated', f => { if (f === page.mainFrame()) navigations++; });
  await page.locator('.panel').getByRole('button', {name: 'Aggiorna ora'}).click();
  await expect(banner(page)).toContainText('Balilla è aggiornata alla versione 0.1.1');
  await expect(installedBuild(page)).toContainText('0.1.1+e2e.b');
  expect(navigations).toBe(1);

  const s = await storage(page);
  const builds = [...new Set(s.cached.map(c => c.split(' ')[0]))].sort();
  expect(builds).toEqual(['balilla-0.1.0+e2e.a', 'balilla-0.1.1+e2e.b', 'balilla-state']);
  expect(s.cached.some(c => /\/v1|version\.json|sw\.js/.test(c))).toBe(false);
});

test('rollback B → A rilevato dal build ID anche con versione inferiore', async ({page}) => {
  await deploy(page, 'b');
  await page.goto('/info');
  await page.waitForFunction(async () => !!(await navigator.serviceWorker.ready).active);
  await page.reload();
  await expect(installedBuild(page)).toContainText('0.1.1+e2e.b');
  await deploy(page, 'a');
  await checkNow(page);
  await expect(banner(page)).toContainText('Versione ripristinata disponibile');
  await expect(banner(page)).toContainText('ritorno alla versione precedente');
  await banner(page).getByRole('button', {name: 'Aggiorna ora'}).click();
  await expect(installedBuild(page)).toContainText('0.1.0+e2e.a');
});

test('aggiornamento obbligatorio senza «Più tardi»', async ({page}) => {
  await installA(page);
  await deploy(page, 'c');
  await checkNow(page);
  await expect(banner(page)).toContainText('Aggiornamento necessario');
  await expect(banner(page)).toContainText('richiede questa versione');
  await expect(banner(page).getByRole('button', {name: 'Più tardi'})).toHaveCount(0);
  await banner(page).getByRole('button', {name: 'Aggiorna ora'}).click();
  await expect(installedBuild(page)).toContainText('0.2.0+e2e.c');
});

test('offline: il controllo non dichiara l’app aggiornata; al ritorno della rete trova la nuova versione', async ({page, context}) => {
  await installA(page);
  await deploy(page, 'b');
  await context.setOffline(true);
  await checkNow(page);
  await expect(page.getByText('Sei offline: impossibile verificare gli aggiornamenti.')).toBeVisible();
  await expect(page.getByText('Stai usando la versione più recente.')).toHaveCount(0);
  // The installed build still opens offline from its own cache.
  await page.reload();
  await expect(installedBuild(page)).toContainText('0.1.0+e2e.a');
  await context.setOffline(false);
  await checkNow(page);
  await expect(banner(page)).toContainText('versione 0.1.1');
});

test('due schede: l’aggiornamento attivato in una ricarica anche l’altra', async ({page, context}) => {
  await installA(page);
  const other = await context.newPage();
  await other.goto('/info');
  await expect(installedBuild(other)).toContainText('0.1.0+e2e.a');
  await deploy(page, 'b');
  await checkNow(page);
  await banner(page).getByRole('button', {name: 'Aggiorna ora'}).click();
  await expect(installedBuild(page)).toContainText('0.1.1+e2e.b');
  await expect(installedBuild(other)).toContainText('0.1.1+e2e.b');
});

test('aggiornamento differito durante una partita e nessun dato sensibile nelle cache', async ({browser}) => {
  await identityWindow();
  const page = await device(browser);
  await installA(page);
  await signup(page, alias('upd'));
  await createMatch(page, '1v1');
  await expect(page.getByText('In attesa dei giocatori').first()).toBeVisible();
  const created = page.waitForResponse(r => r.url().endsWith('/v1/pairings'));
  await page.getByRole('button', {name: 'Mostra QR di invito'}).click();
  await created;

  await deploy(page, 'b');
  await page.evaluate(() => (navigator.serviceWorker.ready).then(r => r.update()));
  await expect(banner(page)).toContainText('Aggiornamento disponibile', {timeout: 20_000});
  await expect(banner(page)).toContainText('dovrai accedere di nuovo con la passkey');
  await banner(page).getByRole('button', {name: 'Aggiorna ora'}).click();
  await expect(banner(page)).toContainText('verrà applicato al termine di la partita in corso');
  await page.waitForTimeout(1500);
  await expect(page.getByRole('img', {name: /QR di invito/})).toBeVisible();   // nothing reloaded

  // Leaving the match ends the critical operation: the update applies, the in-memory session is gone.
  await page.getByRole('link', {name: 'Gioca'}).click();
  await expect(banner(page)).toContainText('Balilla è aggiornata alla versione 0.1.1', {timeout: 30_000});
  await expect(page.getByRole('heading', {name: 'Accedi a Balilla'})).toBeVisible();

  const s = await storage(page);
  expect(s.cached.filter(c => /\/v1|version\.json/.test(c))).toEqual([]);
  const everything = JSON.stringify(s);
  expect(everything).not.toMatch(/session\.|pairing\.|share\.|recovery\.|transfer\./);
  // Only the packs already shown (ADR 0022): public ids and version numbers, nothing about the player.
  const {'balilla.packs.seen': seen = '{}', ...rest} = s.local as Record<string, string>;
  expect(rest).toEqual({});
  for (const [id, version] of Object.entries(JSON.parse(seen) as Record<string, unknown>)) { expect(id).toMatch(/^[a-z0-9-]{2,32}$/); expect(version).toEqual(expect.any(Number)); }
  expect(Object.keys(s.session)).toEqual([]);
  expect(s.dbs).toEqual([]);
});
