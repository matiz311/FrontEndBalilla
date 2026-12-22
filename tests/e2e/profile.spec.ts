import {expect, test, type Page} from '@playwright/test';
import {accept, alias, contractViolations, createMatch, device, inviteLink, linkPhones, signup} from './helpers';

// Profile personalisation (BackendBalilla ADR 0025, 0026): alias with a four-digit number, the player card, friends.
const btn = (p: Page, name: string) => p.getByRole('button', {name, exact: true});
const tab = (p: Page, name: string) => p.getByRole('link', {name, exact: true}).click();

test('stesso alias con numeri diversi, scheda personalizzata, amicizia e cambio alias', async ({browser}) => {
  const opts = {viewport: {width: 360, height: 800}};
  const [a, b, c] = await Promise.all([device(browser, opts), device(browser, opts), device(browser, opts)]);
  const shared = alias('Mario'), other = alias('Chiara');
  await signup(a, shared); await signup(b, shared); await signup(c, other);

  // Two players with the same alias: each card shows its own number.
  const tagOf = async (p: Page) => {
    await tab(p, 'Profilo');
    await expect(p.locator('.player-card .pc-handle')).toContainText(shared);
    return (await p.locator('.player-card .pc-handle .tag').textContent())!;
  };
  const [tagA, tagB] = [await tagOf(a), await tagOf(b)];
  expect(tagA).toMatch(/^#\d{4}$/);
  expect(tagB).toMatch(/^#\d{4}$/);
  expect(tagA).not.toBe(tagB);

  // The editor: chips instead of drop-downs, a live preview, the save bar at the bottom. Saved on the phone.
  await btn(a, 'Modifica profilo').click();
  await expect(a.getByRole('heading', {name: 'Modifica profilo'})).toBeVisible();
  await expect(a.locator('.tabbar')).toBeHidden();
  await a.getByLabel('Soprannome').fill('Punta');
  await expect(a.locator('.editor-preview').getByRole('heading', {name: 'Punta'})).toBeVisible();
  // A ready look first, then the single choices, folded under «Componi il tuo»; the style to learn is on the card too.
  await btn(a, 'Razzo').click();
  await a.getByRole('group', {name: 'Abbinamenti pronti'}).getByRole('button', {name: 'Lido'}).click();
  await a.getByText('Componi il tuo').click();
  for (const choice of ['Oro', 'Attacco', 'Sinistra']) await btn(a, choice).click();
  await a.getByRole('group', {name: 'Colpo preferito'}).getByRole('button', {name: 'Rullata'}).click();
  await a.getByRole('group', {name: 'Stile che vuoi imparare'}).getByRole('button', {name: 'Sponda'}).click();
  await btn(a, 'Salva profilo').click();
  const card = a.locator('.player-card');
  await expect(card.getByRole('heading', {name: 'Punta'})).toBeVisible();
  await expect(card.getByText('Sta imparando: Sponda')).toBeVisible();
  for (const t of ['Attaccante', 'Mano sinistra', 'Rullata']) await expect(card.getByText(t, {exact: true})).toBeVisible();
  await expect(a.getByText(/La scheda resta su questo telefono/)).toBeVisible();

  // Without the number the alias is ambiguous; with it the player is found, but the look arrives only at the table.
  await c.getByRole('link', {name: /^Amici/}).click();
  await c.getByLabel('Cerca un giocatore').fill(shared);
  await btn(c, 'Chiedi amicizia').click();
  await expect(c.getByRole('alert')).toContainText('aggiungi il loro numero');
  await c.getByLabel('Cerca un giocatore').fill(shared + tagA);
  await btn(c, 'Mostra scheda').click();
  await expect(c.getByText(/Non avete ancora giocato insieme/)).toBeVisible();
  await btn(c, 'Chiedi amicizia').click();
  await expect(c.getByText('Richiesta di amicizia inviata.')).toBeVisible();

  // At the table the phones exchange the cards over their direct link, then each keeps the other's.
  await createMatch(a, '1v1');
  await accept(c, await inviteLink(a, /Squadra B, posto 1/), /Squadra B, posto 1/);
  await linkPhones(a, c);
  await expect(c.locator('.team-badges .pc-badge')).toHaveCount(1);
  // The tab bar is hidden while playing: back to Gioca first (the link to the table stays up).
  for (const p of [a, c]) await p.getByRole('link', {name: 'Indietro'}).click();
  await c.getByRole('link', {name: /^Amici/}).click();
  // The player met at the table is under «Con chi hai giocato», with the request already sent.
  const met = c.locator('.met li').filter({hasText: shared});
  await expect(met).toContainText('Richiesta inviata');
  await expect(met.locator('.pc-badge')).toBeVisible();
  await c.getByLabel('Cerca un giocatore').fill(shared + tagA);
  await btn(c, 'Mostra scheda').click();
  const seen = c.locator('.player-card');
  await expect(seen.getByRole('heading', {name: 'Punta'})).toBeVisible();
  await expect(seen.getByText('Attaccante', {exact: true})).toBeVisible();

  await a.getByRole('link', {name: /^Amici/}).click();
  await expect(a.getByRole('heading', {name: 'Richieste ricevute'})).toBeVisible();
  await btn(a, 'Accetta').click();
  const rank = a.locator('.friend-rank li');
  await expect(rank).toHaveCount(1);
  await expect(rank).toContainText(other);
  await rank.getByRole('button', {name: `Metti ${other} tra i preferiti`}).click();
  await expect(rank.getByRole('button', {name: `Togli ${other} tra i preferiti`})).toHaveAttribute('aria-pressed', 'true');

  // Requests handled: the tab no longer shows a count. The alias is on the profile.
  await expect(a.getByRole('link', {name: 'Amici', exact: true})).toBeVisible();
  await tab(a, 'Profilo');
  // The new alias keeps the number, then the change waits 30 days.
  await btn(a, 'Modifica profilo').click();
  await btn(a, 'Cambia alias').click();
  const renamed = alias('Bomber');
  await a.getByLabel('Nuovo alias').fill(renamed);
  await btn(a, 'Conferma alias').click();
  await expect(a.locator('.alias-now')).toHaveText(renamed + tagA);
  await expect(a.getByText(/Potrai cambiarlo di nuovo dal/)).toBeVisible();
  await btn(a, 'Annulla').click();
  await expect(a.locator('.player-card .pc-handle')).toHaveText(renamed + tagA);

  expect(contractViolations).toEqual([]);
});

test('temi a pacchetti: si apre un pacchetto, si sceglie un tema, resta dopo il riavvio', async ({browser}) => {
  const a = await device(browser, {viewport: {width: 360, height: 780}});
  await signup(a, alias('Tifoso'));
  await a.getByRole('link', {name: 'Profilo'}).click();
  await btn(a, 'Modifica profilo').click();
  const packs = a.getByRole('group', {name: 'Pacchetti di temi'});
  await expect(packs.getByRole('button', {name: 'Tavoli'})).toHaveAttribute('aria-pressed', 'true');
  await expect(btn(a, 'Vesuvio azzurro')).toHaveCount(0);
  for (const [pack, themes] of [['Italia', ['Ponte Vecchio viola', 'Laguna arancioverde']], ['I Migliori di Italia', ['Mole bianconera', 'Vesuvio azzurro']]] as const) {
    await packs.getByRole('button', {name: pack, exact: true}).click();
    for (const t of themes) { await btn(a, t).click(); await expect(btn(a, t)).toHaveAttribute('aria-pressed', 'true'); }
  }
  await expect(a.locator('html')).toHaveAttribute('data-theme', 'napoli');
  await a.goto('/');
  await expect(a.locator('html')).toHaveAttribute('data-theme', 'napoli');
});

test('temi d’arte: fregio e quadro sulle pagine, mai durante una partita; nessuna etichetta esce dal riquadro', async ({browser}) => {
  const a = await device(browser, {viewport: {width: 320, height: 700}});
  await signup(a, alias('Pittore'));
  await a.getByRole('link', {name: 'Profilo'}).click();
  await btn(a, 'Modifica profilo').click();
  for (const pack of ['Italia', 'Amarcord Nord', 'Amarcord Centro-Sud', 'Arte antica', 'Arte moderna']) {
    await a.getByRole('group', {name: 'Pacchetti di temi'}).getByRole('button', {name: pack, exact: true}).click();
    expect(await a.evaluate(() => [...document.querySelectorAll('.theme-pick, .pack-pick')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent))).toEqual([]);
  }
  await btn(a, 'Surrealismo').click();
  await btn(a, 'Annulla').click();
  await a.getByRole('link', {name: 'Gioca'}).click();
  await expect(a.locator('.art-frieze')).toBeVisible();
  await expect(a.locator('.art-scene')).toBeVisible();
  await a.getByRole('link', {name: /^Amichevole/}).click();
  await btn(a, 'Inizia l’amichevole').click();
  await expect(btn(a, 'Gol per la tua squadra')).toBeVisible();
  await expect(a.locator('.art-frieze')).toBeHidden();
  await expect(a.locator('.art-scene')).toBeHidden();
});
