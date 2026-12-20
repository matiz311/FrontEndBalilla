import {expect, test, type Page} from '@playwright/test';
import {alias, contractViolations, device, signup} from './helpers';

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

  // The editor: chips instead of drop-downs, a live preview, the save bar at the bottom.
  await btn(a, 'Modifica profilo').click();
  await expect(a.getByRole('heading', {name: 'Modifica profilo'})).toBeVisible();
  await expect(a.locator('.tabbar')).toBeHidden();
  await a.getByLabel('Soprannome').fill('Punta');
  await expect(a.locator('.editor-preview').getByRole('heading', {name: 'Punta'})).toBeVisible();
  await btn(a, 'Razzo').click();
  await btn(a, 'Oro').click();
  await btn(a, 'Attacco').click();
  await btn(a, 'Sinistra').click();
  await btn(a, 'Rullata').click();
  await a.getByLabel('Paese').selectOption('IT');
  await a.getByLabel('Tavolo di casa').fill('Bar Sport');
  await a.getByLabel('Mese').selectOption('2');
  await a.getByLabel('Giorno').selectOption('29');
  await a.getByRole('radio', {name: 'Tutti'}).click();
  await btn(a, 'Salva profilo').click();
  const card = a.locator('.player-card');
  await expect(card.getByRole('heading', {name: 'Punta'})).toBeVisible();
  await expect(card.getByText('Attaccante', {exact: true})).toBeVisible();
  for (const t of ['Mano sinistra', 'Rullata', 'Italia', 'Tavolo: Bar Sport', 'Compleanno il 29 febbraio'])
    await expect(card.getByText(t, {exact: true})).toBeVisible();
  await expect(a.getByText(/Scheda visibile a: tutti/)).toBeVisible();

  // Without the number the alias is ambiguous; with it the card opens, and a friend request starts.
  await tab(c, 'Profilo');
  await c.getByRole('button', {name: /^Amici/}).click();
  await c.getByLabel('Cerca un giocatore').fill(shared);
  await btn(c, 'Mostra scheda').click();
  await expect(c.getByRole('alert')).toContainText('aggiungi il loro numero');
  await c.getByRole('button', {name: 'Indietro'}).click();
  await c.getByLabel('Cerca un giocatore').fill(shared + tagA);
  await btn(c, 'Mostra scheda').click();
  await expect(c.getByRole('heading', {name: 'Punta'})).toBeVisible();
  await btn(c, 'Chiedi amicizia').click();
  await expect(c.getByText('Richiesta di amicizia inviata.')).toBeVisible();

  await a.getByRole('button', {name: /^Amici/}).click();
  await expect(a.getByRole('heading', {name: 'Richieste ricevute'})).toBeVisible();
  await btn(a, 'Accetta').click();
  const rank = a.locator('.friend-rank li');
  await expect(rank).toHaveCount(1);
  await expect(rank).toContainText(other);
  await rank.getByRole('button', {name: `Metti ${other} tra i preferiti`}).click();
  await expect(rank.getByRole('button', {name: `Togli ${other} tra i preferiti`})).toHaveAttribute('aria-pressed', 'true');

  // Back on the profile the summary counts the new friend.
  await a.getByRole('button', {name: 'Indietro'}).click();
  await expect(a.getByRole('button', {name: /^Amici.*1 amico/})).toBeVisible();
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
