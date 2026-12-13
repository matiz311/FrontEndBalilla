import {expect, test} from '@playwright/test';
import {accept, alias, createMatch, declare, device, expectBoard, identityWindow, inviteLink, signup, SYNC} from './helpers';
import {contractViolations} from './helpers';

test.afterEach(() => { expect(contractViolations.splice(0)).toEqual([]); });

test.beforeEach(identityWindow);

test('singolo: registrazione, invito QR, dichiarazioni firmate, Elo, condivisione e revoca', async ({browser}) => {
  const a = await device(browser), b = await device(browser);
  const aliasA = alias('anna'), aliasB = alias('bruno');
  await signup(a, aliasA);
  await signup(b, aliasB);

  await createMatch(a, '1v1');
  await expect(a.getByText('In attesa dei giocatori').first()).toBeVisible();
  await expect(a.getByText(/Gli altri giocatori devono entrare entro le/)).toBeVisible();
  const link = await inviteLink(a, /Squadra B, posto 1/);

  await accept(b, link, /Squadra B, posto 1/);
  await expect(b.getByText('Dichiarazioni aperte').first()).toBeVisible();
  // ADR 0020: once complete there is no time limit to play, only inactivity.
  await expect(b.getByText(/Nessun limite per giocare/)).toBeVisible();

  // The same invite cannot be accepted twice.
  const c = await device(browser);
  await signup(c, alias('carla'));
  await c.goto(link);
  await c.getByRole('button', {name: 'Accedi con passkey'}).click();
  await expect(c.getByText(/Invito scaduto, revocato o già usato/)).toBeVisible();

  await declare(a, 10, 7);
  await expect(a.getByText('Dichiarazione inviata e firmata')).toBeVisible();
  await declare(b, 10, 7);
  await expect(b.getByText('Risultato confermato').first()).toBeVisible();
  await expect(b.locator('.score')).toHaveText(/10 – 7/);
  // The first phone follows by itself: no «Aggiorna».
  await expect(a.getByText('Risultato confermato').first()).toBeVisible(SYNC);

  // Elo: the winner (team A) is above the initial 1000.
  await a.getByRole('link', {name: 'Classifica'}).click();
  const rowA = a.getByRole('row').filter({hasText: aliasA});
  await expect(rowA).toBeVisible();
  expect(Number((await rowA.getByRole('cell').nth(2).textContent())!.replace(/\D/g, ''))).toBeGreaterThan(1000);

  await a.getByRole('link', {name: 'Storico'}).click();
  await a.getByRole('tab', {name: 'Variazioni Elo'}).click();
  await expect(a.getByText(/Elo 1000 → 10\d\d \(\+/)).toBeVisible();

  // Read-only share without an account, then revocation.
  const shared = a.waitForResponse(r => r.url().endsWith('/v1/shares') && r.request().method() === 'POST');
  await a.getByRole('button', {name: 'Condividi il mio storico Elo'}).click();
  const {shareToken} = await (await shared).json() as {shareToken: string};
  const guest = await (await browser.newContext()).newPage();
  await guest.goto(`/condiviso#${shareToken}`);
  await expect(guest.getByRole('heading', {name: 'Storico Elo condiviso'})).toBeVisible();
  await expect(guest.getByText(`Condiviso da ${aliasA}`)).toBeVisible();
  await expect(guest.getByText(/10 – 7/)).toBeVisible();

  await a.getByRole('link', {name: 'Profilo'}).click();
  await a.getByRole('listitem').filter({hasText: 'Storico Elo'}).getByRole('button', {name: 'Revoca'}).click();
  await expect(a.getByText('Nessun link attivo.')).toBeVisible();
  await guest.goto(`/condiviso#${shareToken}`);
  await expect(guest.getByRole('heading', {name: 'Link non disponibile'})).toBeVisible();

  // Logout and login again with the same passkey.
  await a.getByRole('button', {name: 'Esci'}).click();
  await expect(a.getByRole('heading', {name: 'Accedi a Balilla'})).toBeVisible();
  await a.getByRole('button', {name: 'Accedi con passkey'}).click();
  await a.getByRole('link', {name: 'Profilo'}).click();
  await expect(a.getByText(aliasA)).toBeVisible();
});

test('doppio: tre inviti, quattro dichiarazioni, conferma con 3 su 4', async ({browser}) => {
  const players = await Promise.all([0, 1, 2, 3].map(() => device(browser)));
  const [a, mate, b0, b1] = players as [typeof players[0], typeof players[0], typeof players[0], typeof players[0]];
  for (const [i, p] of players.entries()) await signup(p, alias(`dop${i}`));

  await createMatch(a, '2v2');
  const linkMate = await inviteLink(a, /Squadra A, posto 2/);
  const linkB0 = await inviteLink(a, /Squadra B, posto 1/);
  const linkB1 = await inviteLink(a, /Squadra B, posto 2/);
  await accept(mate, linkMate, /Squadra A, posto 2/);

  // Invite pasted instead of opened as link.
  await b0.getByLabel("Oppure incolla l'invito").fill(linkB0);
  await b0.getByRole('button', {name: 'Apri invito'}).click();
  await expect(b0.getByText(/Squadra B, posto 1/)).toBeVisible();
  await b0.getByRole('button', {name: 'Accetta invito'}).click();
  await b0.waitForURL(/\/partita\//);

  await accept(b1, linkB1, /Squadra B, posto 2/);

  await declare(a, 10, 6);
  await declare(mate, 10, 6);
  await declare(b0, 10, 6);
  await declare(b1, 6, 10); // dissent: 3 of 4 still agree
  await expect(b1.getByText('Risultato confermato').first()).toBeVisible();
  await expect(a.locator('.score')).toHaveText(/10 – 6/, SYNC);

  // Contest of a confirmed result voids it.
  await b1.getByRole('button', {name: 'Contesta questa partita'}).click();
  await b1.getByRole('button', {name: 'Conferma contestazione'}).click();
  await expect(b1.getByText('Risultato annullato').first()).toBeVisible();
});

test('risposta persa dopo la firma: la rilettura di submittedByMe evita una seconda firma', async ({browser}) => {
  const a = await device(browser), b = await device(browser);
  await signup(a, alias('lia'));
  await signup(b, alias('max'));
  await createMatch(a, '1v1');
  await accept(b, await inviteLink(a, /Squadra B, posto 1/), /Squadra B, posto 1/);

  // The server stores the signed declaration, but its answer never reaches the app.
  let confirms = 0;
  await a.route('**/v1/matches/*/confirm', async route => { confirms++; await route.fetch(); await route.abort('connectionreset'); });
  await declare(a, 8, 10);
  await expect(a.getByText('Dichiarazione inviata e firmata')).toBeVisible();
  expect(confirms).toBe(1);
});

test('connessione persa durante la partita: stato leggibile e ripresa senza perdere il contesto', async ({browser}) => {
  const a = await device(browser);
  await signup(a, alias('net'));
  await createMatch(a, '1v1');
  await expect(a.getByRole('button', {name: 'Mostra QR di invito'})).toBeVisible();   // detail loaded before going offline
  await a.context().setOffline(true);
  await expect(a.getByText('Sei offline.')).toBeVisible();
  await a.getByRole('button', {name: 'Mostra QR di invito'}).click();
  await expect(a.getByText('Connessione assente o lenta. Controlla la rete e riprova.')).toBeVisible();
  await expect(a.getByText('In attesa dei giocatori').first()).toBeVisible();   // the match view stays open
  await a.context().setOffline(false);
  await expect(a.getByText('Sei offline.')).toHaveCount(0);
  await a.getByRole('button', {name: 'Mostra QR di invito'}).click();
  await expect(a.getByRole('img', {name: /QR di invito/})).toBeVisible();
});

test('invito della propria partita: messaggio chiaro invece di «scaduto»', async ({browser}) => {
  const a = await device(browser);
  await signup(a, alias('alba'));
  await createMatch(a, '1v1');
  const link = await inviteLink(a, /Squadra B, posto 1/);
  await a.goto(link);
  await a.getByRole('button', {name: 'Accedi con passkey'}).click();
  await expect(a.getByText(/Sei già in questa partita/)).toBeVisible();
  await expect(a.getByRole('button', {name: 'Accetta invito'})).toHaveCount(0);
  await a.getByRole('button', {name: 'Apri la partita'}).click();
  await expect(a.getByText('In attesa dei giocatori').first()).toBeVisible();
});

test('partita non iniziata: nuovo QR dopo averlo perso e annullamento', async ({browser}) => {
  const a = await device(browser);
  await signup(a, alias('bice'));
  await createMatch(a, '1v1');
  await inviteLink(a, /Squadra B, posto 1/);
  // The QR lives only in memory: after a reload the author can ask for a new one for the same seat.
  await a.reload();
  await a.getByRole('button', {name: 'Accedi con passkey'}).click();
  await a.getByRole('button', {name: 'Mostra QR di invito'}).click();
  await expect(a.getByRole('img', {name: /QR di invito/})).toBeVisible();
  await a.getByRole('button', {name: 'Annulla questa partita'}).click();
  await a.getByRole('button', {name: 'Annulla la partita'}).click();
  // The panel disappears with the cancellation: the status of the match tells the outcome.
  await expect(a.getByText('La partita è stata chiusa prima di un risultato valido.')).toBeVisible();
  await expect(a.getByRole('button', {name: 'Mostra QR di invito'})).toHaveCount(0);
});

test('segnapunti condiviso: gol, autogol e firma allineati sui due telefoni senza Aggiorna', async ({browser}) => {
  const a = await device(browser), b = await device(browser);
  await signup(a, alias('gol'));
  await signup(b, alias('palo'));
  await createMatch(a, '1v1');
  await accept(b, await inviteLink(a, /Squadra B, posto 1/), /Squadra B, posto 1/);
  // The author sees the opponent join by itself.
  await expect(a.getByText('Dichiarazioni aperte').first()).toBeVisible(SYNC);
  await expect(b.getByRole('heading', {name: 'Dichiara il risultato'})).toBeVisible(SYNC);

  // A backend without the scoreboard (before BackendBalilla #36) keeps the manual declaration. E2E_REQUIRE_LIVE=1
  // makes its presence mandatory, for the private integration run on a backend that includes it.
  const live = await b.getByRole('heading', {name: 'Segnapunti'}).isVisible();
  if (!live) {
    expect(process.env.E2E_REQUIRE_LIVE, 'segnapunti condiviso assente nel backend').not.toBe('1');
    await declare(a, 3, 1);
    await declare(b, 3, 1);
    await expect(a.getByText('Risultato confermato').first()).toBeVisible(SYNC);
    return;
  }
  const refreshes: string[] = [];
  for (const p of [a, b]) p.on('request', r => { if (r.method() === 'GET' && /\/v1\/matches\/[^/]+$/.test(new URL(r.url()).pathname)) refreshes.push(p === a ? 'a' : 'b'); });

  await expectBoard(a, 0, 0);
  await a.getByRole('button', {name: 'Gol per la Squadra A'}).click();
  await expectBoard(a, 1, 0);
  await expectBoard(b, 1, 0);                               // the other phone follows by itself
  await b.getByRole('button', {name: 'Gol per la Squadra B'}).click();
  await expectBoard(a, 1, 1);
  await b.getByRole('button', {name: 'Autogol: un gol alla Squadra A'}).click();
  await expectBoard(b, 2, 1);
  await expectBoard(a, 2, 1);
  await expect(b.getByText(/I tuoi autogol: 1/)).toBeVisible();
  // A mistaken own goal undone on the same phone.
  await a.getByRole('button', {name: 'Autogol: un gol alla Squadra B'}).click();
  await expectBoard(b, 2, 2);
  await a.getByRole('button', {name: /Annulla il mio ultimo tocco \(autogol\)/}).click();
  await expectBoard(a, 2, 1);
  await expectBoard(b, 2, 1);

  // A tap on a revision already overtaken is refused once and never replayed (ADR 0022).
  let scoreCalls = 0;
  await a.route('**/v1/matches/*/score', async route => {
    scoreCalls++;
    const body = route.request().postDataJSON() as {revision: number};
    await route.continue({postData: JSON.stringify({...body, revision: Math.max(0, body.revision - 1)})});
  });
  await a.getByRole('button', {name: 'Gol per la Squadra A'}).click();
  await expect(a.getByText(/Il punteggio era appena cambiato/)).toBeVisible();
  expect(scoreCalls).toBe(1);
  await a.unroute('**/v1/matches/*/score');
  await expectBoard(a, 2, 1);

  // The declaration proposes the scoreboard and each player's own goals.
  await expect(a.getByRole('spinbutton', {name: 'Squadra A'})).toHaveValue('2');
  await expect(a.getByRole('spinbutton', {name: 'Squadra B'})).toHaveValue('1');
  await expect(a.getByLabel('I miei autogol')).toHaveValue('0');
  await expect(b.getByLabel('I miei autogol')).toHaveValue('1');
  await declare(a);
  // The first signature freezes the scoreboard on every phone.
  await expect(b.getByText(/Un giocatore ha firmato: il segnapunti è fermo sul 2 – 1/)).toBeVisible(SYNC);
  await expect(b.getByRole('button', {name: 'Gol per la Squadra B'})).toHaveCount(0);
  await declare(b);
  await expect(b.locator('.score')).toHaveText(/2 – 1/);
  await expect(a.getByText('Risultato confermato').first()).toBeVisible(SYNC);
  await expect(a.locator('.score')).toHaveText(/2 – 1/);
  expect(refreshes.length).toBeGreaterThan(0);            // reads happened, all automatic: the test never clicks Aggiorna
});
