import {expect, test} from '@playwright/test';
import {alias, device, signup} from './helpers';

// Redesign of 21/12/2026 (ADR 0017): the explanations live in a short tutorial, reopened from Profilo.
test('tutorial: si apre dal Profilo, scorre le schede e si chiude', async ({browser}) => {
  const a = await device(browser, {viewport: {width: 360, height: 760}});
  await signup(a, alias('Tuto'));
  await a.getByRole('link', {name: 'Profilo'}).click();
  await a.getByRole('button', {name: 'Come si gioca'}).click();
  const dialog = a.getByRole('dialog', {name: 'Come si gioca'});
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading', {name: 'Crea la partita'})).toBeVisible();
  for (let i = 0; i < 5; i++) await dialog.getByRole('button', {name: 'Avanti'}).click();
  await expect(dialog.getByRole('heading', {name: 'Amichevole'})).toBeInViewport();
  await dialog.getByRole('button', {name: 'Inizia'}).click();
  await expect(dialog).toBeHidden();
  await a.getByRole('button', {name: 'Come si gioca'}).click();
  await a.getByRole('button', {name: 'Salta'}).click();
  await expect(dialog).toBeHidden();
});
