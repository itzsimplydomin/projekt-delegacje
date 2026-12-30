import { expect, type Page } from '@playwright/test';

import { mockApi, type MockState } from './mockApi';

/**
 * Czeka na koniec animacji wejścia (widoki, okna dialogowe), po czym pomiar geometrii/kontrastu jest wiarygodny.
 * Pomija animacje nieskończone (dryf tła „ambient” w global.css) — te nigdy się nie kończą.
 */
export async function waitForEntryAnimations(page: Page): Promise<void> {
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
        // anulowana animacja (element zniknął z DOM) odrzuca `finished` — to nie błąd, po prostu już jej nie ma
        .map((a) => a.finished.catch(() => undefined)),
    ),
  );
}

export async function loginAs(
  page: Page,
  credentials: { email: string; password: string },
  state?: MockState,
): Promise<MockState> {
  const mock = await mockApi(page, state);
  await page.goto('/login');
  await page.getByLabel('Adres email').fill(credentials.email);
  await page.getByLabel(/^Hasło/).fill(credentials.password);
  await page.getByRole('button', { name: 'Zaloguj się' }).click();
  await expect(page).toHaveURL(/\/delegacje/);
  return mock;
}
