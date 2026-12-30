import { expect, test, type Page } from '@playwright/test';

import { loginAs, waitForEntryAnimations } from './helpers';
import { ADMIN, mockApi, USER } from './mockApi';

const VIEWPORTS = [
  { name: 'mały telefon', width: 320, height: 640 },
  { name: 'telefon', width: 375, height: 812 },
  { name: 'telefon poziomo', width: 812, height: 375 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'laptop', width: 1280, height: 720 },
  { name: 'desktop', width: 1920, height: 1080 },
  { name: 'ultrawide', width: 3440, height: 1440 },
] as const;

// Ten plik ustawia własne viewporty, więc uruchamiamy go tylko w jednym projekcie.
test.skip(({ isMobile }) => isMobile, 'viewporty ustawiane ręcznie');

for (const viewport of VIEWPORTS) {
  test.describe(`${viewport.name} ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    const noHorizontalScroll = async (page: Page) => {
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, 'poziome przewijanie strony').toBeLessThanOrEqual(0);
    };

    test('logowanie bez poziomego przewijania', async ({ page }) => {
      await mockApi(page);
      await page.goto('/login');
      await expect(page.getByRole('button', { name: 'Zaloguj się' })).toBeVisible();
      await noHorizontalScroll(page);
    });

    test('lista i panel admina: nawigacja i prezentacja danych dopasowane do ekranu', async ({
      page,
    }) => {
      await loginAs(page, ADMIN);
      await expect(page.getByText('Gdańsk').first()).toBeVisible();
      await noHorizontalScroll(page);

      const wide = viewport.width >= 1024;
      const tablet = viewport.width >= 768;
      // nawigacja: dolny pasek na wąskich, panel boczny od 1024px
      await expect(page.getByRole('navigation', { name: 'Główna nawigacja (dolna)' })).toBeVisible({
        visible: !wide,
      });
      await expect(
        page.getByRole('navigation', { name: 'Główna nawigacja', exact: true }),
      ).toBeVisible({ visible: wide });
      // dane: tabela od 768px, karty poniżej
      await expect(page.getByRole('table', { name: 'Lista delegacji' })).toBeVisible({
        visible: tablet,
      });
      await expect(page.getByRole('list', { name: 'Lista delegacji' })).toBeVisible({
        visible: !tablet,
      });

      await page.getByRole('link', { name: 'Użytkownicy' }).locator('visible=true').first().click();
      await expect(page.getByRole('heading', { name: 'Użytkownicy', level: 1 })).toBeVisible();
      await noHorizontalScroll(page);
    });

    test('okno dialogowe mieści się w ekranie', async ({ page }) => {
      await loginAs(page, USER);
      await page.getByRole('button', { name: 'Nowa delegacja' }).first().click();
      await expect(page.getByRole('dialog')).toBeVisible();
      // pomiar po zakończeniu animacji wejścia (w jej trakcie okno jest przesunięte)
      await waitForEntryAnimations(page);
      const box = await page.getByRole('dialog').boundingBox();
      if (!box) throw new Error('Brak okna dialogowego');
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
      expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
      await expect(page.getByRole('button', { name: 'Dodaj delegację' })).toBeInViewport();
    });
  });
}
