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

const openPack = async (p: Page, name: string | RegExp) => { const b = p.getByRole('heading', {name}).getByRole('button'); if (await b.getAttribute('aria-expanded') === 'false') await b.click(); };
const token = (p: Page, name: string) => p.evaluate(n => document.documentElement.style.getPropertyValue(n), name);

test('shop: temi dei pacchetti dell’app, scelta che resta dopo il riavvio', async ({browser}) => {
  const a = await device(browser, {viewport: {width: 360, height: 780}});
  await signup(a, alias('Tifoso'));
  await a.getByRole('link', {name: 'Shop', exact: true}).click();
  await expect(a.getByRole('heading', {name: /^Tavoli/}).getByRole('button')).toHaveAttribute('aria-expanded', 'true');
  await expect(btn(a, 'Napoli')).toHaveCount(0);
  for (const p of ['Italia', 'I Migliori di Italia']) { await btn(a, `Scarica ${p}`).click(); await expect(btn(a, `Scarica ${p}`)).toHaveCount(0); }
  for (const [pack, themes] of [[/^Italia/, ['Firenze', 'Venezia']], ['I Migliori di Italia', ['Torino bianconera', 'Napoli']]] as const) {
    await openPack(a, pack);
    for (const t of themes) { await btn(a, t).click(); await expect(btn(a, t)).toHaveAttribute('aria-pressed', 'true'); }
  }
  await a.goto('/');
  await expect(a.locator('html')).toHaveAttribute('data-theme', 'napoli');
  // The crest behind the page and behind the «Gol» of team A, in the colour of the city.
  await expect(a.locator('.crest-backdrop')).toBeVisible();
  expect(await token(a, '--goal-a')).toBe('#2d9fe0');
  // Who had one of these themes before 0.5.3, when they were part of the app, gets it back.
  await a.evaluate(() => { localStorage.removeItem('balilla.packs'); localStorage.setItem('balilla.theme', 'firenze'); });
  await a.goto('/');
  await expect(a.locator('html')).toHaveAttribute('data-theme', 'firenze');
});

test('shop: tavolozze, un colore di un pacchetto su una parte dell’app', async ({browser}) => {
  const a = await device(browser, {viewport: {width: 360, height: 780}});
  await signup(a, alias('Colori'));
  await a.getByRole('link', {name: 'Shop', exact: true}).click();
  const [ground, teamA, wood] = [await token(a, '--ground'), await token(a, '--team-a'), await token(a, '--wood')];
  await btn(a, 'Scarica I Migliori di Italia').click();
  await btn(a, 'Squadra A').click();
  await openPack(a, 'I Migliori di Italia');
  const swatch = a.getByRole('button', {name: 'Squadra A: colore 5 di I Migliori di Italia'});
  await swatch.click();
  await expect(swatch).toHaveAttribute('aria-pressed', 'true');
  expect(await token(a, '--team-a')).not.toBe(teamA);
  expect([await token(a, '--ground'), await token(a, '--wood')]).toEqual([ground, wood]);
  await a.goto('/shop');
  await btn(a, 'Accedi con passkey').click();
  await expect(a.getByText('con i tuoi colori')).toBeVisible();
  expect(await token(a, '--team-a')).not.toBe(teamA);
  await btn(a, 'Torna ai colori del tema').click();
  expect(await token(a, '--team-a')).toBe(teamA);
});

test('shop: un pacchetto si scarica, si usa e si rimuove; se arriva rovinato non si installa', async ({browser}) => {
  const a = await device(browser, {viewport: {width: 320, height: 700}});
  await signup(a, alias('Pittore'));
  await a.route('**/packs/moderna-*.json', async r => { const res = await r.fetch(); await r.fulfill({response: res, body: (await res.text()).replace('Surrealismo', 'Surrealista')}); });
  await a.getByRole('link', {name: 'Shop', exact: true}).click();
  await btn(a, 'Scarica Arte moderna').click();
  await expect(a.getByRole('alert')).toContainText('non è arrivato integro');
  await expect(btn(a, 'Scarica Arte moderna')).toBeVisible();
  await a.unroute('**/packs/moderna-*.json');
  await btn(a, 'Scarica Arte moderna').click();
  await btn(a, 'Surrealismo').click();
  for (const pack of ['I Migliori di Italia', 'Italia', 'Amarcord Nord', 'Amarcord Centro-Sud', 'Arte antica', 'Coro sintetico']) {
    await btn(a, `Scarica ${pack}`).click();
    await expect(a.getByRole('group', {name: `Temi di ${pack}`})).toBeVisible();
    expect(await a.evaluate(() => [...document.querySelectorAll('.theme-pick, .pack, .slot, .tabbar a')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent))).toEqual([]);
  }
  await expect(a.getByText('Hai già tutti i pacchetti.')).toBeVisible();
  // The drawings stay out of a match.
  await a.getByRole('link', {name: 'Gioca'}).click();
  await expect(a.locator('.art-frieze')).toBeVisible();
  await a.evaluate(() => { document.querySelector<HTMLElement>('.app')!.style.minHeight = '3000px'; window.scrollTo(0, 900); });
  expect((await a.locator('.art-frieze').boundingBox())!.y, 'il fregio resta in alto').toBe(0);
  await a.evaluate(() => { document.querySelector<HTMLElement>('.app')!.style.minHeight = ''; window.scrollTo(0, 0); });
  await expect(a.locator('.art-backdrop')).toBeVisible();
  await a.getByRole('link', {name: /^Amichevole/}).click();
  await btn(a, 'Inizia l’amichevole').click();
  await expect(btn(a, 'Gol per la tua squadra')).toBeVisible();
  await expect(a.locator('.art-frieze')).toBeHidden();
  await expect(a.locator('.art-backdrop')).toBeHidden();
  await btn(a, 'Annulla l’amichevole').click();
  // Installed packs work offline after a restart; removing the one in use goes back to Tavolo.
  await a.goto('/shop');
  await expect(a.locator('html')).toHaveAttribute('data-theme', 'surrealismo');
  await btn(a, 'Accedi con passkey').click();
  a.once('dialog', d => void d.accept());
  await btn(a, 'Rimuovi Arte moderna').click();
  await expect(a.locator('html')).toHaveAttribute('data-theme', 'tavolo');
  await expect(btn(a, 'Scarica Arte moderna')).toBeVisible();
});

test('shop: il catalogo si controlla ogni volta che si entra', async ({browser}) => {
  const a = await device(browser), search = btn(a, 'Cerca nuovi pacchetti');
  await signup(a, alias('Assidua'));
  await a.waitForLoadState('networkidle');
  let asked = 0;
  a.on('request', r => { if (r.url().endsWith('/packs/catalog-2.json')) asked++; });
  const nav = a.getByRole('navigation');
  for (const visit of [1, 2, 3]) {
    await nav.getByRole('link', {name: /^Shop/}).click();
    await expect.poll(() => asked, {message: `ingresso ${visit}`}).toBe(visit);
    await expect(search).toBeEnabled();
    await nav.getByRole('link', {name: 'Gioca'}).click();
  }
  // Back to the app left on the Shop.
  await nav.getByRole('link', {name: /^Shop/}).click();
  await expect.poll(() => asked).toBe(4);
  await a.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect.poll(() => asked).toBe(5);
});

test('shop: un pacchetto uscito dopo l’app si trova da solo, con un segno sulla scheda, o cercandolo', async ({browser}) => {
  const a = await device(browser, {viewport: {width: 320, height: 700}}), url = '**/packs/catalog-2.json';
  let hidden = ['moderna', 'nord'];
  await a.route(url, async r => { const res = await r.fetch(), body = await res.json(); await r.fulfill({response: res, json: {...body, packs: body.packs.filter((p: {id: string}) => !hidden.includes(p.id))}}); });
  await signup(a, alias('Curiosa'));
  const tab = a.getByRole('navigation').getByRole('link', {name: /^Shop/});
  await tab.click();
  await expect(btn(a, 'Scarica Arte antica')).toBeVisible();
  await btn(a, 'Cerca nuovi pacchetti').click();
  await expect(a.getByText('Nessun pacchetto nuovo.')).toBeVisible();
  await expect(a.locator('.pack-new')).toHaveCount(0);
  // By hand, without leaving the Shop.
  hidden = ['nord'];
  await btn(a, 'Cerca nuovi pacchetti').click();
  await expect(a.getByRole('region', {name: 'Arte moderna'})).toContainText('Nuovo');
  // By itself, at the next start.
  hidden = [];
  await a.goto('/');
  await btn(a, 'Accedi con passkey').click();
  await expect(tab).toHaveAccessibleName(/una novità/);
  await tab.click();
  await expect(a.getByRole('region', {name: 'Amarcord Nord'})).toContainText('Nuovo');
  await expect(a.locator('.pack-new')).toHaveCount(1);
  await expect(tab).not.toHaveAccessibleName(/novità/);
  await btn(a, 'Scarica Amarcord Nord').click();
  await expect(a.getByRole('group', {name: 'Temi di Amarcord Nord'})).toBeVisible();
  // Offline the packs already known stay on the page.
  await a.unroute(url); await a.route(url, r => r.abort());
  await btn(a, 'Cerca nuovi pacchetti').click();
  await expect(a.getByRole('alert')).toContainText('Non riesco a scaricare');
  await expect(btn(a, 'Scarica Arte antica')).toBeVisible();
});
