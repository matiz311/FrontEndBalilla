import {expect, test} from '@playwright/test';
import {accept, alias, createMatch, declare, device, expectBoard, identityWindow, inviteLink, linkPhones, signup, SYNC} from './helpers';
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
  await expect(b.getByText(/Se nessuno gioca o firma, si chiude alle/)).toBeVisible();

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
  // One list for matches and Elo, with the same summary as the friendly matches.
  await expect(a.getByRole('tab')).toHaveText(['Partite', 'Amichevoli']);
  await expect(a.getByRole('heading', {name: 'Come stai andando'})).toBeVisible();
  await expect(a.getByRole('row', {name: /Singolo 1 100% 10–7/})).toBeVisible();
  const played = a.getByRole('link', {name: /Vittoria Tu contro .*, 10 a 7/});
  await expect(played).toContainText(/Elo 1000 → 10\d\d\+/);
  if (process.env.SHOT) await a.screenshot({path: process.env.SHOT, fullPage: true});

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
  await expect(a.getByRole('heading', {name: aliasA, exact: true})).toBeVisible();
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
  // Voided matches stay in the database only: neither Gioca nor Storico lists them.
  await b1.getByRole('link', {name: 'Gioca'}).click();
  await expect(b1.getByRole('heading', {name: 'Gioca'})).toBeVisible();
  await expect(b1.getByText(/contro .*, 6 a 10/)).toHaveCount(0);
  await b1.getByRole('link', {name: 'Storico', exact: true}).click();
  await expect(b1.getByText('Nessuna partita.')).toBeVisible();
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

test('segnapunti tra i telefoni: collegamento automatico senza QR aggiuntivi, gol e autogol senza server, firma', async ({browser}) => {
  const a = await device(browser), b = await device(browser);
  await signup(a, alias('gol'));
  // Capture the real WebRTC channel on the guest so the test can interrupt just the direct link.
  await b.addInitScript(() => {
    const Native = window.RTCPeerConnection;
    let channel: RTCDataChannel | undefined;
    window.RTCPeerConnection = class extends Native {
      override createDataChannel(label: string, options?: RTCDataChannelInit) {
        channel = super.createDataChannel(label, options);
        return channel;
      }
    };
    Object.assign(window, {disconnectBalillaTestLink: () => channel?.close()});
  });
  await signup(b, alias('palo'));
  await createMatch(a, '1v1');
  await accept(b, await inviteLink(a, /Squadra B, posto 1/), /Squadra B, posto 1/);
  // The author sees the opponent join by itself.
  await expect(a.getByText('Dichiarazioni aperte').first()).toBeVisible(SYNC);
  await expect(b.getByRole('heading', {name: 'Segnapunti'})).toBeVisible(SYNC);

  // The author's phone counts alone too; the other phone scores only once linked.
  await expectBoard(a, 0, 0);
  await linkPhones(a, b);
  await expect(a.getByText('Collegamento diretto con 1 telefono, senza server.')).toBeVisible();

  // From here the server is unreachable for both phones. Every change still reaches the other phone
  // over the direct link without any attempted API request while the table is connected.
  const server: string[] = [];
  for (const p of [a, b]) await p.route('**/v1/**', route => { server.push(new URL(route.request().url()).pathname); return route.abort(); });
  const direct = {timeout: 5_000};
  await a.getByRole('button', {name: 'Gol per la Squadra A'}).click();
  await expectBoard(a, 1, 0, direct);
  await expectBoard(b, 1, 0, direct);
  await expect(a.getByText('Punteggio ricevuto da 1 su 1')).toBeVisible(direct);
  await b.getByRole('button', {name: 'Gol per la Squadra B'}).click();
  await expectBoard(a, 1, 1, direct);
  await b.getByRole('button', {name: 'Autogol: un gol alla Squadra A'}).click();
  await expectBoard(a, 2, 1, direct);
  await expectBoard(b, 2, 1, direct);
  await expect(b.getByText(/I tuoi autogol: 1/)).toBeVisible();
  // A mistaken own goal undone on the same phone.
  await a.getByRole('button', {name: 'Autogol: un gol alla Squadra B'}).click();
  await expectBoard(b, 2, 2, direct);
  await a.getByRole('button', {name: /Annulla il mio ultimo tocco \(autogol\)/}).click();
  await expectBoard(a, 2, 1, direct);
  await expectBoard(b, 2, 1, direct);
  expect(server).toEqual([]);
  // Break the WebRTC link while the API stays blocked. The guest notices it, the author can continue,
  // and automatic renegotiation after API recovery restores the same board with no duplicated goals.
  await b.evaluate(() => (window as unknown as {disconnectBalillaTestLink: () => void}).disconnectBalillaTestLink());
  await expect(b.getByText(/Potrai segnare appena questo telefono è collegato/)).toBeVisible(direct);
  await expect(b.getByRole('button', {name: 'Gol per la Squadra B'})).toBeDisabled();
  await expect(a.getByText('Puoi già segnare su questo telefono.')).toBeVisible(direct);
  await a.getByRole('button', {name: 'Gol per la Squadra A'}).click();
  await expectBoard(a, 3, 1, direct);
  for (const p of [a, b]) await p.unroute('**/v1/**');
  await linkPhones(a, b);
  await expectBoard(b, 3, 1, direct);
  await a.getByRole('button', {name: /Annulla il mio ultimo tocco/}).click();
  await expectBoard(a, 2, 1, direct);
  await expectBoard(b, 2, 1, direct);
  // Only match state, activity, and a fresh handshake on disconnection.
  expect(server.filter(p => !/^\/v1\/matches\/[A-Za-z0-9_-]+(\/(activity|signal))?$/.test(p))).toEqual([]);

  // Closing early (an agreed stop) takes two taps under the field and stops the scoreboard on every phone.
  await a.getByRole('button', {name: 'Chiudi la partita ora'}).click();
  await a.getByRole('button', {name: 'Sì, chiudi e dichiara'}).click();
  await expect(b.locator('.closed-card')).toContainText('Partita chiusa2 – 1', direct);
  await expect(b.getByRole('button', {name: 'Gol per la Squadra B'})).toHaveCount(0);
  // The declaration is a screen of its own: no scoreboard behind it, one question at a time from the proposal.
  await expect(a.locator('.table-board')).toHaveCount(0);
  await expect(a.getByRole('spinbutton', {name: 'Squadra A'})).toHaveValue('2');
  await expect(a.getByRole('spinbutton', {name: 'Squadra B'})).toHaveValue('1');
  await a.getByRole('button', {name: 'Avanti', exact: true}).click();
  await expect(a.getByLabel('I miei autogol')).toHaveValue('0');
  await a.getByRole('button', {name: 'Indietro'}).click();
  await b.getByRole('button', {name: 'Dichiara il risultato', exact: true}).click();
  await b.getByRole('button', {name: 'Avanti', exact: true}).click();
  await expect(b.getByLabel('I miei autogol')).toHaveValue('1');
  await b.getByRole('button', {name: 'Indietro'}).click();
  await declare(a);
  await declare(b);
  await expect(b.locator('.score')).toHaveText(/2 – 1/);
  // The last signature tells the author's phone to read the server once: no waiting for the next read.
  await expect(a.getByText('Risultato confermato').first()).toBeVisible(direct);
  await expect(a.locator('.score')).toHaveText(/2 – 1/);
});

test('doppio: segnapunti a stella sul telefono dell’autore, ogni gol su tutti e quattro', async ({browser}) => {
  const players = await Promise.all([0, 1, 2, 3].map(() => device(browser)));
  const [a, mate, b0, b1] = players as [typeof players[0], typeof players[0], typeof players[0], typeof players[0]];
  for (const [i, p] of players.entries()) await signup(p, alias(`stella${i}`));
  await createMatch(a, '2v2');
  await a.evaluate(() => Object.defineProperty(navigator, 'clipboard', {value: {
    writeText: (text: string) => { Object.assign(window, {tableInvite: text}); },
  }}));
  await a.getByRole('button', {name: 'Mostra QR unico del tavolo'}).click();
  await expect(a.getByRole('img', {name: 'QR unico del tavolo'})).toBeVisible();
  await a.getByRole('button', {name: 'Copia codice tavolo'}).click();
  const code = await a.evaluate(() => (window as unknown as {tableInvite: string}).tableInvite);
  for (const [page, seat] of [[mate, 'Squadra A, posto 2'], [b0, 'Squadra B, posto 1'], [b1, 'Squadra B, posto 2']] as const) {
    await page.getByLabel("Oppure incolla l'invito").fill(code);
    await page.getByRole('button', {name: 'Apri invito'}).click();
    await page.getByRole('button', {name: 'Entra in ' + seat}).click();
    await page.waitForURL(/\/partita\//);
  }
  await expect(a.getByRole('heading', {name: 'Segnapunti'})).toBeVisible(SYNC);
  for (const p of [mate, b0, b1]) {
    await expect(p.getByRole('heading', {name: 'Segnapunti'})).toBeVisible(SYNC);
    await linkPhones(a, p);
  }
  await expect(a.getByText('Collegamento diretto con 3 telefoni, senza server.')).toBeVisible();
  await expect(a.getByRole('button', {name: /^Collega/})).toHaveCount(0);   // everybody linked

  const direct = {timeout: 5_000};
  await b1.getByRole('button', {name: 'Gol per la Squadra B'}).click();       // relayed by the author's phone
  await mate.getByRole('button', {name: 'Gol per la Squadra A'}).click();
  await b0.getByRole('button', {name: 'Autogol: un gol alla Squadra A'}).click();
  for (const p of players) await expectBoard(p, 2, 1, direct);
  await b0.getByRole('button', {name: 'Chiudi la partita ora'}).click();
  await b0.getByRole('button', {name: 'Sì, chiudi e dichiara'}).click();
  for (const p of [a, mate, b1]) await expect(p.locator('.closed-card')).toContainText('Partita chiusa2 – 1', direct);
  await b1.getByRole('button', {name: 'Dichiara il risultato', exact: true}).click();
  for (const p of [b0, b1]) await p.getByRole('button', {name: 'Avanti', exact: true}).click();
  await expect(b0.getByLabel('I miei autogol')).toHaveValue('1');
  await expect(b1.getByLabel('I miei autogol')).toHaveValue('0');
});

test('gol contestato: decide chi ha segnato, poi il segnapunti si chiude a partita vinta', async ({browser}) => {
  const a = await device(browser), b = await device(browser);
  await signup(a, alias('punta'));
  await signup(b, alias('porta'));
  await createMatch(a, '1v1');
  await accept(b, await inviteLink(a, /Squadra B, posto 1/), /Squadra B, posto 1/);
  await expect(b.getByRole('heading', {name: 'Segnapunti'})).toBeAttached(SYNC);
  await linkPhones(a, b);
  const direct = {timeout: 5_000};

  // The opponent disputes the goal; only its scorer can decide, and here cancels it.
  await a.getByRole('button', {name: 'Gol per la Squadra A'}).click();
  await expectBoard(b, 1, 0, direct);
  await b.getByRole('button', {name: /^Contesta l’ultimo gol/}).click();
  await expect(b.getByText(/Gol contestato .*: decide/)).toBeVisible(direct);
  await expect(a.getByText(/contesta il tuo gol/)).toBeVisible(direct);
  await expect(b.getByRole('button', {name: 'Confermo il gol'})).toHaveCount(0);
  await a.getByRole('button', {name: 'Annullo il gol'}).click();
  await expectBoard(a, 0, 0, direct);
  await expectBoard(b, 0, 0, direct);

  // A second dispute, kept by the scorer: the goal stays and the record shows both decisions.
  await a.getByRole('button', {name: 'Gol per la Squadra A'}).click();
  await expectBoard(b, 1, 0, direct);
  await b.getByRole('button', {name: /^Contesta l’ultimo gol/}).click();
  await a.getByRole('button', {name: 'Confermo il gol'}).click();
  await expect(b.getByText(/Gol contestato/)).toHaveCount(0, direct);
  await b.getByText(/^Gol della partita/).click();
  await expect(b.getByText(/contestato, confermato/)).toBeVisible();
  await expect(b.getByText(/contestato, annullato/)).toBeVisible();

  // To 10 with two goals of lead: the table says who won and the author closes the board for everybody.
  for (let i = 0; i < 8; i++) await a.getByRole('button', {name: 'Gol per la Squadra A'}).click();
  await expect(a.getByText('Palla partita per la Squadra A.')).toBeVisible(direct);
  await a.getByRole('button', {name: 'Gol per la Squadra A'}).click();
  await expectBoard(b, 10, 0, direct);
  await expect(b.getByText('Vince la Squadra A')).toBeVisible(direct);
  // A won game takes no more goals: the scoring bar becomes the end-of-match card.
  for (const p of [a, b]) await expect(p.getByRole('button', {name: /^Gol per la Squadra/})).toHaveCount(0);
  await a.getByRole('button', {name: 'Chiudi e dichiara il risultato'}).click();
  await expect(a.getByRole('heading', {name: 'Dichiara il risultato'})).toBeFocused();
  await expect(b.locator('.closed-card')).toContainText('Partita chiusa10 – 0', direct);
  for (const p of [a, b]) await expect(p.getByRole('button', {name: 'Gol per la Squadra A'})).toHaveCount(0);
  // Closing does not replace the signatures: each player still declares and signs.
  await b.getByRole('button', {name: 'Dichiara il risultato', exact: true}).click();
  await expect(b.getByRole('heading', {name: 'Dichiara il risultato'})).toBeFocused();
  await expect(b.getByRole('spinbutton', {name: 'Squadra A'})).toHaveValue('10');
});

test('partita in corso annullata dal segnapunti: si ferma per tutti, senza Elo', async ({browser}) => {
  const a = await device(browser), b = await device(browser);
  await signup(a, alias('annul'));
  await signup(b, alias('lato'));
  await createMatch(a, '1v1');
  await accept(b, await inviteLink(a, /Squadra B, posto 1/), /Squadra B, posto 1/);
  await expect(b.getByRole('button', {name: 'Gol per la Squadra B'})).toBeEnabled({timeout: 20_000});
  await b.getByRole('button', {name: 'Gol per la Squadra B'}).click();
  await expectBoard(a, 0, 1, {timeout: 5_000});

  await b.getByRole('button', {name: 'Annulla la partita', exact: true}).click();
  await expect(b.getByRole('heading', {name: 'Annulla la partita'})).toBeFocused();
  await b.getByRole('button', {name: 'Annulla la partita in corso'}).click();
  await expect(b.getByText(/partita in corso verrà annullata per tutti/)).toBeVisible();
  await b.getByRole('button', {name: 'Sì, annulla la partita'}).click();
  for (const p of [a, b]) {
    await expect(p.getByText('Annullata').first()).toBeVisible(SYNC);
    await expect(p.getByRole('button', {name: 'Gol per la Squadra A'})).toHaveCount(0);
  }
  // No Elo: both players keep the initial rating and have no rating change in their history.
  for (const p of [a, b]) {
    await p.getByRole('link', {name: 'Profilo'}).click();
    await expect(p.locator('.rating-value')).toHaveText('1000');
    await expect(p.getByText('Il grafico compare dopo la prima partita confermata.')).toBeVisible();
    await p.getByRole('link', {name: 'Storico', exact: true}).click();
    await expect(p.getByText('Nessuna partita.')).toBeVisible(SYNC);
    await expect(p.getByRole('button', {name: /scadute|annullate/})).toHaveCount(0);
    await expect(p.getByRole('heading', {name: 'Come stai andando'})).toHaveCount(0);
    await expect(p.getByText(/Elo \d+ → \d+/)).toHaveCount(0);
  }
});
