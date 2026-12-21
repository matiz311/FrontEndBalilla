import {expect, test, type Page} from '@playwright/test';
import {alias, contractViolations, createMatch, device, signup} from './helpers';

// Owner's request of 21/12/2026 (BackendBalilla ADR 0027): friendly matches without Elo and friends' matches where the
// creator seats friends directly, scores for everybody and signs first; the friends confirm later from the app.
const btn = (p: Page, name: string | RegExp) => p.getByRole('button', {name, exact: typeof name === 'string'});

test('amichevole: un telefono segna, nessuno firma, il risultato resta al giocatore', async ({browser}) => {
  const a = await device(browser, {viewport: {width: 360, height: 760}});
  await signup(a, alias('Solo'));
  await a.getByRole('link', {name: /^Amichevole/}).click();
  await expect(a.getByRole('heading', {name: 'Amichevole'})).toBeVisible();
  await a.getByLabel('Avversario (facoltativo)').fill('Luca');
  await btn(a, 'Inizia l’amichevole').click();

  // «Gol» is fixed at the bottom, full width and tall: reachable with the thumb.
  const gol = btn(a, 'Gol per la tua squadra');
  await expect(gol).toBeVisible();
  const box = (await gol.boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(96);
  expect(box.width).toBeGreaterThan(300);
  expect(box.y + box.height).toBeGreaterThan(760 - 40);
  await expect(a.locator('.tabbar')).toBeHidden();

  await btn(a, 'Gol per Luca').click();
  await btn(a, 'Gol per Luca').click();
  for (let i = 0; i < 10; i++) await gol.click();
  // The fixed bar stays at the bottom after scrolling.
  await a.mouse.wheel(0, 600);
  await expect(btn(a, 'Chiudi e salva')).toBeInViewport();
  await btn(a, 'Chiudi e salva').click();
  await expect(a.getByText('Risultato 10 – 2 salvato.')).toBeVisible();
  const row = a.locator('.group-row').filter({hasText: 'Tu contro Luca, 10 a 2'});
  await expect(row).toBeVisible();
  await row.getByRole('button', {name: /Elimina l’amichevole/}).click();
  await expect(a.getByText('Nessuna amichevole ancora.')).toBeVisible();
  expect(contractViolations).toEqual([]);
});

test('partita tra amici: il creatore mette l’amico al tavolo, segna e firma; l’amico conferma dall’app', async ({browser}) => {
  const opts = {viewport: {width: 360, height: 800}};
  const [a, b] = await Promise.all([device(browser, opts), device(browser, opts)]);
  const nameA = alias('Capo'), nameB = alias('Amico');
  await signup(a, nameA); await signup(b, nameB);
  // Friends first.
  await b.getByRole('link', {name: /^Amici/}).click();
  await b.getByLabel('Cerca un giocatore').fill(nameA);
  await btn(b, 'Chiedi amicizia').click();
  await expect(btn(b, 'Ritira richiesta')).toBeVisible();
  await a.getByRole('link', {name: /^Amici/}).click();
  await btn(a, 'Accetta').click();

  await createMatch(a, '1v1');
  await btn(a, 'Gioca con gli amici, senza QR').click();
  const pick = a.getByLabel(/Amico per B/);
  await pick.selectOption((await pick.locator('option', {hasText: nameB}).getAttribute('value'))!);
  await btn(a, 'Metti al tavolo in B1').click();

  // The match starts at once on the creator's phone, scored there for everybody.
  const gol = btn(a, 'Gol per la tua squadra');
  await expect(gol).toBeVisible();
  await btn(a, new RegExp(`^Gol per ${nameB}`)).click();
  for (let i = 0; i < 10; i++) await gol.click();
  await btn(a, 'Chiudi e firma il risultato').click();
  await expect(a.getByRole('heading', {name: 'Dichiara il risultato'})).toBeVisible();
  // Score prefilled from the scoreboard: through the steps to the signature.
  for (let i = 0; i < 5 && !(await btn(a, /Firma e invia|Conferma risultato/).isVisible()); i++) {
    await a.locator('.wizard').locator('button.primary[type=submit]').first().click();
  }
  await expect(a.locator('.review-score')).toContainText('10 – 1');
  await btn(a, /Firma e invia|Conferma risultato/).click();
  await expect(a.getByText(/hanno 24 ore per firmare/)).toBeVisible();

  // The friend finds it in Gioca and confirms in one step.
  await b.getByRole('link', {name: 'Gioca'}).click();
  await btn(b, 'Aggiorna').click();
  const notice = b.locator('.panel').filter({has: b.getByRole('heading', {name: 'Da confermare'})});
  await expect(notice).toBeVisible();
  await notice.getByRole('link').first().click();
  await expect(b.getByRole('heading', {name: 'Confermi il risultato?'})).toBeVisible();
  await expect(b.getByText(new RegExp(`${nameA}.*ha firmato 10 – 1`))).toBeVisible();
  await btn(b, /Firma e invia|Conferma risultato/).click();
  await expect(b.getByText('Risultato confermato')).toBeVisible();
  expect(contractViolations).toEqual([]);
});
