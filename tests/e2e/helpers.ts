import {readFileSync} from 'node:fs';
import {expect, type Browser, type BrowserContextOptions, type Page, type Response} from '@playwright/test';

// Every /v1 answer seen by the app is checked against the public contract, whichever backend runs (Worker or mock).
const contract = JSON.parse(readFileSync(new URL('../../contract/v1.json', import.meta.url), 'utf8')) as {
  routes: Array<{id: string; method: string; path: string; status: number; response: string[] | 'array'}>;
};
const routes = contract.routes.map(r => ({...r, regex: new RegExp('^' + r.path.replace(/\{\w+\}/g, '[A-Za-z0-9_-]{1,128}') + '$')}));
export const contractViolations: string[] = [];

async function checkContract(res: Response) {
  const url = new URL(res.url());
  if (!url.pathname.startsWith('/v1/')) return;
  const method = res.request().method();
  const route = routes.find(r => r.method === method && r.regex.test(url.pathname));
  if (!route) { contractViolations.push(`${method} ${url.pathname}: not in the contract`); return; }
  if (res.headers()['cache-control'] !== 'no-store') contractViolations.push(`${route.id}: Cache-Control is not no-store`);
  let body: unknown;
  try { body = await res.json(); } catch { return; }       // aborted by the test (lost answer)
  if (res.status() >= 400) {
    if (typeof (body as {error?: {code?: unknown}})?.error?.code !== 'string') contractViolations.push(`${route.id}: error without code`);
    return;
  }
  if (res.status() !== route.status) contractViolations.push(`${route.id}: status ${res.status()} instead of ${route.status}`);
  if (route.response === 'array') { if (!Array.isArray(body)) contractViolations.push(`${route.id}: not an array`); return; }
  for (const key of route.response) if (!Object.hasOwn(body as object, key)) contractViolations.push(`${route.id}: missing ${key}`);
}

/** A new browser context with its own virtual passkey authenticator: one context models one phone. */
export async function device(browser: Browser, options: BrowserContextOptions = {}): Promise<Page> {
  // Only the device options given (for example a mobile project's): the browser fixture adds the project defaults.
  const keys = ['baseURL', 'viewport', 'userAgent', 'deviceScaleFactor', 'isMobile', 'hasTouch'] as const;
  const context = await browser.newContext(Object.fromEntries(keys.filter(k => options[k] !== undefined).map(k => [k, options[k]])));
  context.on('response', r => { void checkContract(r); });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('WebAuthn.enable');
  await cdp.send('WebAuthn.addVirtualAuthenticator', {options: {
    protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true,
    isUserVerified: true, automaticPresenceSimulation: true,
  }});
  return page;
}

let n = 0;
/** Synthetic alias, unique per run. */
export const alias = (who: string) => `${who}${Date.now().toString(36)}${(n++).toString(36)}`;

export async function signup(page: Page, name: string): Promise<string> {
  await page.goto('/');
  await page.getByRole('tab', {name: 'Crea account'}).click();
  await page.getByLabel('Alias pubblico').fill(name);
  await page.getByLabel('Nome', {exact: true}).fill('Prova');
  await page.getByRole('button', {name: 'Crea passkey e account'}).click();
  await expect(page.getByRole('heading', {name: 'Codice di recupero'})).toBeVisible();
  const code = (await page.getByLabel('Codice di recupero', {exact: true}).textContent())!.trim();
  expect(code).toMatch(/^recovery\./);
  await page.getByLabel('Ho salvato il codice di recupero').check();
  await page.getByRole('button', {name: 'Continua'}).click();
  await expect(page.getByRole('heading', {name: 'Gioca'})).toBeVisible();
  return code;
}

/** Creates a match and returns its id (from the URL). */
export async function createMatch(page: Page, format: '1v1' | '2v2'): Promise<string> {
  await page.getByRole('link', {name: 'Gioca'}).click();
  await page.getByRole('button', {name: format === '1v1' ? 'Singolo 1 contro 1' : 'Doppio 2 contro 2'}).click();
  await page.waitForURL(/\/partita\//);
  return page.url().split('/partita/')[1]!;
}

/** Shows the invite QR for a seat and returns the invite link shown to the user (copied from the clipboard fallback). */
export async function inviteLink(page: Page, seatHeading: RegExp): Promise<string> {
  const seat = page.locator('.seat').filter({has: page.getByRole('heading', {name: seatHeading})});
  const created = page.waitForResponse(r => r.url().endsWith('/v1/pairings') && r.request().method() === 'POST');
  await seat.getByRole('button', {name: 'Mostra QR di invito'}).click();
  const body = await (await created).json() as {pairingToken: string};
  await expect(seat.getByRole('img', {name: /QR di invito/})).toBeVisible();
  return `${new URL(page.url()).origin}/invito#${body.pairingToken}`;
}

/** Opens an invite link as the system camera would: a cold start, so the in-memory session is gone and the
 * app asks for the passkey before showing the invite. The fragment is removed from the address bar. */
export async function accept(page: Page, link: string, place: RegExp) {
  await page.goto(link);
  expect(new URL(page.url()).hash).toBe('');
  await expect(page.getByRole('heading', {name: 'Accedi per aprire l’invito'})).toBeVisible();
  await page.getByRole('button', {name: 'Accedi con passkey'}).click();
  await expect(page.getByText(place)).toBeVisible();
  await page.getByRole('button', {name: 'Accetta invito'}).click();
  await page.waitForURL(/\/partita\//);
}

/** Longest wait for a server change made on another phone without a direct link: one read every 5 s while the roster forms, every 15 s once the match is pending. */
export const SYNC = {timeout: 30_000};

/** Declares and signs. Without scores the proposal of the shared scoreboard is kept (it must already be shown). The
 * form appears by itself when the last player joins: the view syncs without «Aggiorna». */
export async function declare(page: Page, scoreA?: number, scoreB?: number) {
  await openDeclaration(page);
  if (scoreA !== undefined && scoreB !== undefined) {
    await page.getByRole('spinbutton', {name: 'Squadra A'}).fill(String(scoreA));
    await page.getByRole('spinbutton', {name: 'Squadra B'}).fill(String(scoreB));
  }
  // One question per screen: result, own goals, table, then one comment per player, teammate first.
  await page.getByRole('button', {name: 'Avanti', exact: true}).click();
  await expect(page.getByRole('heading', {name: 'Quanti autogol hai fatto?'})).toBeFocused();
  await page.getByRole('button', {name: 'Avanti', exact: true}).click();
  await page.getByRole('button', {name: 'Nessun problema'}).click();
  await expect(page.getByRole('heading', {name: /^Un commento su/})).toBeVisible();
  await page.getByRole('button', {name: 'Gran partita, complimenti!'}).click();
  for (let i = 0; i < 4; i++) {
    const last = page.getByRole('button', {name: /vai al riepilogo$/i});
    if (await last.isVisible()) { await last.click(); break; }
    await page.getByRole('button', {name: /^(Avanti|Salta)$/}).click();
    if (i === 0) await page.getByLabel('Oppure scrivi tu').fill('Bella rullata dalla difesa');
  }
  await expect(page.getByRole('heading', {name: 'Riepilogo da firmare'})).toBeVisible();
  await page.getByRole('button', {name: 'Firma e invia'}).click();
  await expect(page.getByText('Dichiarazione inviata e firmata')
    .or(page.getByText('Risultato confermato').first())
    .or(page.getByText('Senza consenso').first())).toBeVisible();
}

/** Opens the declaration: straight away without a scoreboard, from the closed field, or by closing the match first. */
export async function openDeclaration(page: Page) {
  const title = page.getByRole('heading', {name: 'Dichiara il risultato'});
  const open = page.getByRole('button', {name: 'Dichiara il risultato', exact: true});
  const close = page.getByRole('button', {name: 'Chiudi la partita ora'});
  await expect(title.or(open).or(close).first()).toBeVisible(SYNC);
  if (await close.isVisible()) {
    await close.click();
    await page.getByRole('button', {name: 'Sì, chiudi e dichiara'}).click();
  } else if (await open.isVisible()) await open.click();
  await expect(page.getByRole('heading', {name: 'Risultato finale'})
    .or(page.getByRole('heading', {name: 'Riepilogo da firmare'}))).toBeVisible();
}

/** Goals shown by the scoreboard of a phone. */
export const board = (page: Page) => ({
  a: page.locator('.board-team.team-A .board-goals'),
  b: page.locator('.board-team.team-B .board-goals'),
});

/** Waits until a phone shows the given scoreboard, without touching «Aggiorna». */
export async function expectBoard(page: Page, a: number, b: number, options = SYNC) {
  const goals = board(page);
  await expect(goals.a).toHaveText(String(a), options);
  await expect(goals.b).toHaveText(String(b), options);
}

/** No scanner, paste or manual action after accepting the invite. */
export async function linkPhones(author: Page, other: Page) {
  await expect(other.getByText('Collegamento diretto con il telefono dell’autore, senza server.')).toBeVisible(SYNC);
  for (const p of [author, other]) await expect(p.locator('.live .qr, .live video')).toHaveCount(0);
}

/** The local BackendBalilla Worker keys every unauthenticated identity call on one address ("local") with a 20/min
 * limit: against it set E2E_IDENTITY_PAUSE_MS=61000 so that each test starts in a fresh window. The mock has no limit. */
export const identityWindow = () => new Promise(r => setTimeout(r, Number(process.env.E2E_IDENTITY_PAUSE_MS ?? 0)));
