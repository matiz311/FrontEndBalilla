import {expect, test} from '@playwright/test';
import {alias, device, identityWindow, signup} from './helpers';
import {contractViolations} from './helpers';

test.afterEach(() => { expect(contractViolations.splice(0)).toEqual([]); });

test.beforeEach(identityWindow);

test('associazione di un secondo dispositivo con confronto dell’impronta', async ({browser}) => {
  const phone = await device(browser), tablet = await device(browser);
  const name = alias('tess');
  await signup(phone, name);
  await phone.getByRole('link', {name: 'Profilo'}).click();
  const started = phone.waitForResponse(r => r.url().endsWith('/v1/auth/transfer/start'));
  await phone.getByRole('button', {name: 'Avvia associazione'}).click();
  const {transferToken} = await (await started).json() as {transferToken: string};
  await expect(phone.getByRole('img', {name: /associare un nuovo dispositivo/})).toBeVisible();

  await tablet.goto(`/dispositivo#${transferToken}`);
  await tablet.getByRole('button', {name: 'Crea passkey'}).click();
  const shown = (await tablet.locator('code.fingerprint').textContent())!;

  await expect(phone.locator('code.fingerprint')).toHaveText(shown, {timeout: 20_000});
  await phone.getByLabel(/Il codice coincide/).check();
  await phone.getByRole('button', {name: 'Approva con passkey'}).click();

  await tablet.getByRole('button', {name: 'Conferma con la nuova passkey'}).click({timeout: 20_000});
  await expect(tablet.getByText('Dispositivo associato')).toBeVisible();
  await tablet.getByRole('button', {name: "Vai all'accesso"}).click();
  await tablet.getByRole('button', {name: 'Accedi con passkey'}).click();
  await tablet.getByRole('link', {name: 'Profilo'}).click();
  await expect(tablet.getByRole('heading', {name, exact: true})).toBeVisible();
  await phone.getByRole('button', {name: 'Aggiorna stato'}).click();
  await expect(phone.getByText('Dispositivo associato')).toBeVisible();
});

test('recupero con codice: nuova passkey e nuovo codice', async ({browser}) => {
  const old = await device(browser), fresh = await device(browser);
  const name = alias('rita');
  const code = await signup(old, name);
  await fresh.goto('/');
  await fresh.getByRole('tab', {name: 'Recupera'}).click();
  await fresh.getByLabel('Codice di recupero', {exact: true}).fill(code);
  await fresh.getByRole('button', {name: 'Recupera account'}).click();
  const next = (await fresh.getByLabel('Codice di recupero', {exact: true}).textContent())!.trim();
  expect(next).not.toBe(code);
  await fresh.getByLabel('Ho salvato il codice di recupero').check();
  await fresh.getByRole('button', {name: 'Continua'}).click();
  await fresh.getByRole('link', {name: 'Profilo'}).click();
  await expect(fresh.getByRole('heading', {name, exact: true})).toBeVisible();

  // The previous session is revoked.
  await old.getByRole('link', {name: 'Classifica'}).click();
  await expect(old.getByRole('heading', {name: 'Accedi a Balilla'})).toBeVisible();
});
