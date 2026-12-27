import {expect, test, type Page} from '@playwright/test';
import {alias, contractViolations, createMatch, declare, device, expectBoard, signup, SYNC} from './helpers';

// Owner's request of 21/12/2026 (BackendBalilla ADR 0027): friendly matches without Elo and friends' matches where the
// creator seats friends directly, scores for everybody and signs first; the friends confirm later from the app.
const btn = (p: Page, name: string | RegExp) => p.getByRole('button', {name, exact: typeof name === 'string'});

test('amichevole: un telefono segna, nessuno firma, il risultato resta al giocatore', async ({browser}) => {
  const a = await device(browser, {viewport: {width: 360, height: 760}});
  await signup(a, alias('Solo'));
  await a.getByRole('link', {name: /^Amichevole/}).click();
  await expect(a.getByRole('heading', {name: 'Amichevole'})).toBeVisible();
  await a.getByLabel('Avversario (facoltativo)').fill('Luca');
  await btn(a, 'Rullata').click();
  await btn(a, 'Inizia l’amichevole').click();

  // The phone is the scoreboard: two equal «Gol», one at each edge of the screen (ADR 0019).
  const gol = btn(a, 'Gol per la tua squadra');
  await expect(gol).toBeVisible();
  const box = (await gol.boundingBox())!;
  const far = (await btn(a, 'Gol per Luca').boundingBox())!;
  expect(far.height).toBe(box.height);
  expect(far.width).toBe(box.width);
  expect(far.y).toBeLessThan(140);
  expect(box.height).toBeGreaterThanOrEqual(84);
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
  await expect(a.locator('.group-row').filter({hasText: 'Tu contro Luca, 10 a 2'})).toBeVisible();
  // The same match in the training log, by style; there it can be deleted.
  await a.getByRole('link', {name: 'Storico e andamento'}).click();
  await expect(a.getByRole('heading', {name: 'Come stai andando'})).toBeVisible();
  await expect(a.getByRole('row', {name: /Rullata 1 100%/})).toBeVisible();
  const row = a.locator('.group-row').filter({hasText: 'Tu contro Luca, 10 a 2'});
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
  // The friend is told inside the app, without changing screen, and can leave it for later.
  const bar = b.getByRole('alert', {name: 'Avviso'});
  await expect(bar).toContainText(`${nameA} ha iniziato un singolo con te`, {timeout: 25_000});
  await btn(b, 'Chiudi l’avviso').click();
  await expect(bar).toBeHidden();

  // The match starts at once on the creator's phone, scored there for everybody.
  const gol = btn(a, 'Gol per la tua squadra');
  await expect(gol).toBeVisible();
  await btn(a, new RegExp(`^Gol per ${nameB}`)).click();
  for (let i = 0; i < 9; i++) await gol.click();
  // The app restarted in the middle of the match: the score is still there.
  const url = a.url();
  await a.goto(url);
  await btn(a, 'Accedi con passkey').click();
  await expectBoard(a, 9, 1);
  await gol.click();
  await btn(a, 'Chiudi e dichiara il risultato').click();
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

test('invito rifiutato: chi ha invitato lo vede subito e può invitare di nuovo', async ({browser}) => {
  const [a, b] = await Promise.all([device(browser), device(browser)]);
  const nameA = alias('Capo'), nameB = alias('Amico');
  await signup(a, nameA); await signup(b, nameB);
  await friends(a, b, nameA);
  await createMatch(a, '1v1');
  await btn(a, 'Gioca con gli amici, senza QR').click();
  const invite = async () => {
    const pick = a.getByLabel(/Amico per B/);
    await pick.selectOption((await pick.locator('option', {hasText: nameB}).getAttribute('value'))!);
    await btn(a, 'Oppure manda un invito da accettare').click();
    await expect(a.getByText(`Invito inviato a ${nameB}`)).toBeVisible();
  };
  await invite();
  await b.getByRole('link', {name: 'Gioca'}).click();
  await btn(b, 'Controlla inviti').click();
  await btn(b, 'Rifiuta invito').click();
  await expect(btn(b, 'Rifiuta invito')).toBeHidden();
  // Without touching anything on the sender's phone.
  await expect(a.getByText(`${nameB} ha rifiutato l’invito.`)).toBeVisible({timeout: 15_000});
  await expect(a.getByText(/scaduto/)).toHaveCount(0);
  await invite();
  await expect(a.getByText(`${nameB} ha rifiutato l’invito.`)).toBeHidden();
  await btn(b, 'Controlla inviti').click();
  await btn(b, 'Entra senza QR').click();
  await expect(a.getByRole('heading', {name: 'Segnapunti'})).toBeVisible(SYNC);
  expect(contractViolations).toEqual([]);
});

async function friends(a: Page, b: Page, nameA: string) {
  await b.getByRole('link', {name: /^Amici/}).click();
  await b.getByLabel('Cerca un giocatore').fill(nameA);
  await btn(b, 'Chiedi amicizia').click();
  await expect(btn(b, 'Ritira richiesta')).toBeVisible();
  // The request reaches the other phone by itself, on whatever screen it is, and is accepted from there.
  const bar = a.getByRole('alert', {name: 'Avviso'});
  await expect(bar).toContainText('ti chiede l’amicizia', {timeout: 25_000});
  await bar.getByRole('button', {name: 'Accetta'}).click();
  await expect(bar).toBeHidden();
}

test('l’amico apre l’avviso e segna dal suo telefono, senza QR; alias con spazi', async ({browser}) => {
  const opts = {viewport: {width: 360, height: 800}};
  const [a, b] = await Promise.all([device(browser, opts), device(browser, opts)]);
  const nameA = alias('Mario Rossi '), nameB = alias('Ugo');
  await signup(a, '  ' + nameA.replace(' ', '   ')); await signup(b, nameB);
  await friends(a, b, nameA);
  await createMatch(a, '1v1');
  await btn(a, 'Gioca con gli amici, senza QR').click();
  const pick = a.getByLabel(/Amico per B/);
  await pick.selectOption((await pick.locator('option', {hasText: nameB}).getAttribute('value'))!);
  await btn(a, 'Metti al tavolo in B1').click();
  await btn(a, `Gol per ${nameB}`).click();                              // alone at the table: the creator scores for both
  await btn(b, 'Segna i tuoi gol').click({timeout: 25_000});
  await expectBoard(b, 0, 1);
  // Linked: the friend scores from their phone and the creator's half for them steps aside.
  await expect(a.getByText(`Segna ${nameB}`)).toBeVisible(SYNC);
  await btn(b, 'Gol per la Squadra B').click();
  await expectBoard(a, 0, 2);
  await btn(a, 'Gol per la tua squadra').click();
  await expectBoard(b, 1, 2);
  for (const p of [a]) await declare(p);
  await expect(b.getByRole('heading', {name: 'Confermi il risultato?'})).toBeVisible(SYNC);
  await btn(b, 'Firma e invia').click();
  await expect(b.getByText('Risultato confermato')).toBeVisible();
  expect(contractViolations).toEqual([]);
});

test('squadre: creazione, nuovo nome, ruoli nell’amichevole e nel doppio', async ({browser}) => {
  const a = await device(browser, {viewport: {width: 360, height: 800}});
  await signup(a, alias('Capitano'));
  await a.getByRole('link', {name: /^Amici/}).click();
  await a.getByRole('link', {name: 'Squadre'}).click();
  await btn(a, 'Crea una squadra').click();
  await a.getByLabel('Nome della squadra').fill('I Rullatori');
  await a.getByLabel('Nome del secondo giocatore').fill('Sara');
  await a.getByRole('group', {name: 'Chi attacca di solito?'}).getByRole('button', {name: 'Sara'}).click();
  await btn(a, 'Salva squadra').click();
  await expect(a.getByRole('article', {name: 'Squadra I Rullatori'})).toContainText('SaraAttacco');
  await btn(a, 'Modifica I Rullatori').click();
  await a.getByLabel('Nome della squadra').fill('Bar Sport');
  await btn(a, 'Salva squadra').click();
  await expect(a.getByRole('article', {name: 'Squadra Bar Sport'})).toBeVisible();

  // Friendly 2v2 with the saved team: mate, roles and name come with it.
  await a.getByRole('link', {name: 'Gioca'}).click();
  await a.getByRole('link', {name: /^Amichevole/}).click();
  await btn(a, 'Doppio').click();
  await btn(a, 'Bar Sport').click();
  await expect(a.getByLabel('Il tuo compagno (facoltativo)')).toHaveValue('Sara');
  await a.getByLabel('Primo avversario (facoltativo)').fill('Ugo');
  await a.getByRole('group', {name: 'Chi attacca da loro?'}).getByRole('button', {name: 'Ugo'}).click();
  await btn(a, 'Inizia l’amichevole').click();
  await expect(a.getByText('Attacco Sara, difesa tu')).toBeVisible();
  await expect(a.getByText('Attacco Ugo, difesa secondo')).toBeVisible();
  for (let i = 0; i < 10; i++) await btn(a, 'Gol per la tua squadra').click();
  await btn(a, 'Chiudi e salva').click();
  await expect(a.locator('.group-row').filter({hasText: 'Bar Sport contro Ugo, 10 a 0'})).toBeVisible();

  // In a rated 2v2 each player says who attacks and may use a team's name.
  await createMatch(a, '2v2');
  const side = a.getByRole('region', {name: 'Schieramento'});
  await side.getByRole('button', {name: 'Tu', exact: true}).click();
  await expect(side.getByRole('button', {name: 'Tu', exact: true})).toHaveAttribute('aria-pressed', 'true');
  await side.getByRole('button', {name: 'Dai un nome: la tua squadra'}).click();
  await side.getByRole('button', {name: 'Bar Sport'}).click();
  await expect(a.getByRole('heading', {name: /^Bar Sport/})).toBeVisible();
  await a.getByRole('link', {name: /^Amici/}).click();
  await a.getByRole('link', {name: 'Squadre'}).click();
  await expect(a.getByRole('article', {name: 'Squadra Bar Sport'})).toContainText('1 su 1');
  expect(contractViolations).toEqual([]);
});
