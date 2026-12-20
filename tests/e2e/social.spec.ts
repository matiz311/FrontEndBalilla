import {test, expect} from '@playwright/test';
import {alias, signup, device, createMatch, declare, contractViolations} from './helpers';
test('Quattro amici, foto e copertina, ingresso senza QR e risultato', async ({browser}) => {
  test.skip(process.env.BALILLA_SOCIAL_E2E !== '1', 'Richiede il servizio sociale locale di prova');
  // Four signups against the real service wait for its identity rate limit (E2E_IDENTITY_PAUSE_MS each).
  const pause = Number(process.env.E2E_IDENTITY_PAUSE_MS ?? 0);
  test.setTimeout(180_000 + 6 * pause);
  const ps = await Promise.all([0, 1, 2, 3].map(() => device(browser, {viewport: {width: 360, height: 800}})));
  const names = ['Luca', 'Sara', 'Giulia', 'Marco'].map(alias),
    [a, b, c, d] = ps;
  for (const [i, p] of ps.entries()) {
    await signup(p, names[i]);
  }
  const btn = (p, name) => p.getByRole('button', {name, exact: true});
  const go = (p, name) => p.getByRole('link', {name, exact: true}).click();
  await go(a, 'Profilo');
  await btn(a, 'Modifica profilo').click();
  await a.getByLabel('Soprannome').fill('Punta');
  await btn(a, 'Attacco').click();
  const buf = await a.screenshot();
  for (const label of ['Scegli foto', 'Scegli copertina']) {
    await a.getByLabel(label).setInputFiles({name: 'prova.png', mimeType: 'image/png', buffer: buf});
    await expect(btn(a, label === 'Scegli foto' ? 'Rimuovi foto' : 'Rimuovi copertina')).toBeVisible();
  }
  await btn(a, 'Salva profilo').click();
  await expect(a.getByRole('heading', {name: 'Punta', exact: true})).toBeVisible();
  await a.getByRole('button', {name: /^Amici/}).click();
  for (const [i, p] of ps.entries()) {
    if (!i) continue;
    await a.getByLabel('Cerca un giocatore').fill(names[i]);
    await btn(a, 'Chiedi amicizia').click();
    await expect(a.locator('.contact-list').getByText(names[i])).toBeVisible();
    await go(p, 'Profilo');
    await p.getByRole('button', {name: /^Amici/}).click();
    await btn(p, 'Accetta').click();
    await expect(p.locator('.friend-rank')).toContainText(names[0]);
    if (i === 1) {
      await p.getByLabel('Cerca un giocatore').fill(names[0]);
      await btn(p, 'Mostra scheda').click();
      // The look of a card travels only between phones at the table (ADR 0015): not yet.
      await expect(p.getByText(/Non avete ancora giocato insieme/)).toBeVisible();
    }
  }
  await createMatch(a, '2v2');
  await btn(a, 'Invita amici senza QR').click();
  for (const [p, slot] of [
    [b, 'A2'],
    [c, 'B1'],
    [d, 'B2'],
  ]) {
    const name = names[ps.indexOf(p)];
    const pick = a.getByLabel('Amico per ' + slot);
    await pick.selectOption((await pick.locator('option', {hasText: name}).textContent())!);
    await btn(a, 'Invita in ' + slot).click();
    await expect(a.getByText('Invito inviato a ' + name)).toBeVisible();
  }
  for (const p of [b, c, d]) {
    await go(p, 'Gioca');
    await btn(p, 'Controlla inviti').click();
    await btn(p, 'Entra senza QR').click();
    await p.waitForURL(/\/partita\//);
  }
  for (const p of ps) await expect(p.getByRole('heading', {name: 'Segnapunti'})).toBeVisible({timeout: 18000});
  // Linked at the table: a's photo reaches the other phones through the hub.
  for (const p of [b, c, d]) await expect(p.getByRole('img', {name: 'Foto di Punta'})).toBeVisible({timeout: 18000});
  // The four signatures share the service's per-address identity limit with the signups just made.
  if (pause) await new Promise(r => setTimeout(r, pause));
  for (const p of ps) await declare(p, 10, 7);
  for (const p of ps) await expect(p.getByText('Risultato confermato').first()).toBeVisible({timeout: 21000});
  await go(b, 'Profilo');
  await expect(b.locator('.player-card')).toContainText('1 vinta e 0 perse');
  // After the match b keeps a's card, photo and cover included.
  await b.getByRole('button', {name: /^Amici/}).click();
  await b.getByLabel('Cerca un giocatore').fill(names[0]);
  await btn(b, 'Mostra scheda').click();
  await expect(b.getByRole('heading', {name: 'Punta', exact: true})).toBeVisible();
  await expect(b.getByRole('img', {name: 'Foto di Punta'})).toBeVisible();
  await expect(b.getByRole('img', {name: 'Copertina'})).toBeVisible();
  expect(contractViolations).toEqual([]);
});
