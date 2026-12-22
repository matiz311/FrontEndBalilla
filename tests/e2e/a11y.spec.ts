import AxeBuilder from '@axe-core/playwright';
import {expect, test, type Page} from '@playwright/test';
import {alias, contractViolations, createMatch, device, identityWindow, signup} from './helpers';

// Automated WCAG 2.1 A/AA checks (axe-core) on every screen, in light and dark mode. They do not replace the
// VoiceOver/TalkBack checks of docs/HUMAN_TESTING.md.
test.beforeEach(identityWindow);
test.afterEach(() => { expect(contractViolations.splice(0)).toEqual([]); });

async function audit(page: Page, name: string, found: string[]) {
  await page.waitForLoadState('networkidle');
  const result = await new AxeBuilder({page}).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  for (const v of result.violations) found.push(`${name}: ${v.id} (${v.impact}) ${v.nodes.map(n => n.target.join(' ')).slice(0, 3).join(' | ')}`);
}

for (const scheme of ['light', 'dark'] as const) {
  test(`accessibilità automatica delle schermate (${scheme})`, async ({browser}) => {
    const page = await device(browser);
    await page.emulateMedia({colorScheme: scheme});
    const found: string[] = [];
    await page.goto('/');
    await audit(page, 'accesso', found);
    await page.getByRole('tab', {name: 'Crea account'}).click();
    await audit(page, 'registrazione', found);
    await page.goto('/info'); await audit(page, 'informazioni', found);
    await page.goto('/privacy'); await audit(page, 'privacy', found);
    await page.goto('/condizioni'); await audit(page, 'condizioni', found);
    await page.goto('/condiviso'); await audit(page, 'link non disponibile', found);

    await signup(page, alias(`a11y${scheme}`));
    await audit(page, 'gioca', found);
    await createMatch(page, '2v2');
    await page.getByRole('button', {name: 'Mostra QR di invito'}).first().click();
    await expect(page.getByRole('img', {name: /QR di invito/}).first()).toBeVisible();
    await audit(page, 'partita', found);
    await page.getByRole('link', {name: 'Storico'}).click(); await audit(page, 'storico', found);
    await page.getByRole('link', {name: 'Classifica'}).click(); await audit(page, 'classifica', found);
    await page.getByRole('link', {name: 'Profilo'}).click(); await audit(page, 'profilo', found);
    await page.getByRole('button', {name: 'Modifica profilo'}).click(); await audit(page, 'modifica profilo', found);
    await page.getByRole('button', {name: 'Annulla', exact: true}).click();
    await page.getByRole('link', {name: 'Shop', exact: true}).click(); await page.getByText('Da scaricare').waitFor(); await audit(page, 'shop', found);
    await page.getByRole('button', {name: 'Accento'}).click(); await audit(page, 'shop, tavolozze', found);
    await page.getByRole('link', {name: 'Amici', exact: true}).click();
    await page.getByRole('link', {name: 'Squadre'}).click(); await audit(page, 'squadre', found);
    await page.getByRole('button', {name: 'Crea una squadra'}).click(); await audit(page, 'nuova squadra', found);
    await page.getByRole('link', {name: 'Gioca'}).click();
    await page.getByRole('link', {name: /^Amichevole/}).click();
    await page.getByRole('button', {name: 'Doppio'}).click(); await audit(page, 'amichevole', found);
    await page.getByRole('button', {name: 'Inizia l’amichevole'}).click(); await audit(page, 'segnapunti a due lati', found);
    expect(found).toEqual([]);
  });
}
