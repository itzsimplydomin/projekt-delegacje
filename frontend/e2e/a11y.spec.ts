// eslint-disable-next-line import-x/no-named-as-default -- oficjalny sposób importu wg dokumentacji axe
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

import { loginAs, waitForEntryAnimations } from './helpers';
import { ADMIN, mockApi, USER } from './mockApi';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function expectNoViolations(page: Page) {
  // axe mierzy kontrast na bieżących pikselach, a widoki wjeżdżają z animacją (opacity)
  await waitForEntryAnimations(page);
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(
    violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.map((n) => n.target.join(' ')).slice(0, 3),
    })),
  ).toEqual([]);
}

for (const theme of ['light', 'dark'] as const) {
  test.describe(`dostępność (axe, WCAG 2.2 AA) — motyw ${theme}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((value) => {
        localStorage.setItem('delegacje.theme', value);
      }, theme);
    });

    test('logowanie', async ({ page }) => {
      await mockApi(page);
      await page.goto('/login');
      await expect(page.getByRole('button', { name: 'Zaloguj się' })).toBeVisible();
      await expectNoViolations(page);
    });

    test('logowanie z błędami walidacji', async ({ page }) => {
      await mockApi(page);
      await page.goto('/login');
      await page.getByRole('button', { name: 'Zaloguj się' }).click();
      await expect(page.getByText('Podaj hasło.')).toBeVisible();
      await expectNoViolations(page);
    });

    test('lista delegacji i okna dialogowe', async ({ page }) => {
      await loginAs(page, USER);
      await expect(page.getByText('Gdańsk').first()).toBeVisible();
      await expectNoViolations(page);

      await page.getByRole('button', { name: 'Nowa delegacja' }).first().click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await expectNoViolations(page);
    });

    test('panel admina i ustawienia', async ({ page }) => {
      await loginAs(page, ADMIN);
      await page.getByRole('link', { name: 'Użytkownicy' }).first().click();
      await expect(page.getByRole('heading', { name: 'Użytkownicy', level: 1 })).toBeVisible();
      await expectNoViolations(page);

      await page.getByRole('link', { name: 'Ustawienia' }).first().click();
      await expect(page.getByRole('heading', { name: 'Ustawienia', level: 1 })).toBeVisible();
      await expectNoViolations(page);
    });
  });
}
