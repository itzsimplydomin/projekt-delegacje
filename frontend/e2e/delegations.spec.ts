import { expect, test } from '@playwright/test';

import { loginAs } from './helpers';
import { USER } from './mockApi';

test.describe('delegacje (użytkownik)', () => {
  test('widzi tylko własne delegacje z poprawnymi statusami', async ({ page }) => {
    await loginAs(page, USER);
    await expect(page.getByText('Gdańsk').first()).toBeVisible();
    await expect(page.getByText('Łódź').first()).toBeVisible();
    await expect(page.getByText('Kraków').first()).toBeVisible();
    await expect(page.getByText('Poznań')).toHaveCount(0); // cudza delegacja

    await expect(page.getByText('Zakończona').first()).toBeVisible();
    await expect(page.getByText('W trakcie').first()).toBeVisible();
    await expect(page.getByText('Planowana').first()).toBeVisible();
  });

  test('wyszukiwanie ignoruje polskie znaki i zapisuje stan w URL', async ({ page }) => {
    await loginAs(page, USER);
    await page.getByLabel('Szukaj').fill('lodz');
    await expect(page).toHaveURL(/q=lodz/);
    await expect(page.getByText('Łódź').first()).toBeVisible();
    await expect(page.getByText('Gdańsk')).toHaveCount(0);

    await page.getByLabel('Szukaj').fill('xyz-nie-ma');
    await expect(page.getByRole('heading', { name: 'Brak wyników' })).toBeVisible();
    await page.getByRole('button', { name: 'Wyczyść filtry' }).first().click();
    await expect(page.getByText('Gdańsk').first()).toBeVisible();
    await expect(page).not.toHaveURL(/q=/);
  });

  test('filtr statusu działa i odtwarza się z adresu URL', async ({ page }) => {
    await loginAs(page, USER);
    await page.getByRole('button', { name: /^Planowana/ }).click();
    await expect(page).toHaveURL(/status=planned/);
    await expect(page.getByText('Kraków').first()).toBeVisible();
    await expect(page.getByText('Gdańsk')).toHaveCount(0);

    await page.reload();
    await expect(page.getByRole('button', { name: /^Planowana/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByText('Gdańsk')).toHaveCount(0);
  });

  test('tworzy delegację: godziny w liście są dokładnie takie, jakie wpisano (bez przesunięcia strefy)', async ({
    page,
  }) => {
    const state = await loginAs(page, USER);
    await page.getByRole('button', { name: 'Nowa delegacja' }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Nowa delegacja' });

    await dialog.getByLabel('Miejsce').fill('Wrocław');
    await dialog.getByLabel('Rozpoczęcie').fill('2027-03-10T07:30');
    await dialog.getByLabel('Zakończenie').fill('2027-03-11T19:45');
    await dialog.getByLabel('Uwagi').fill('Spotkanie z klientem');
    await dialog.getByRole('button', { name: 'Dodaj delegację' }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByText('Dodano delegację.')).toBeVisible();
    await expect(page.getByText('Wrocław').first()).toBeVisible();
    await expect(page.getByText('10.03.2027 07:30').first()).toBeVisible();
    await expect(page.getByText('11.03.2027 19:45').first()).toBeVisible();

    // serwer dostał czas ścienny bez strefy (to samo zobaczy PDF)
    const created = state.delegations.find((d) => d.miejsce === 'Wrocław');
    expect(created?.dataRozpoczecia).toBe('2027-03-10T07:30:00Z');
  });

  test('waliduje zakres dat i wymagane pola', async ({ page }) => {
    await loginAs(page, USER);
    await page.getByRole('button', { name: 'Nowa delegacja' }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Nowa delegacja' });

    await dialog.getByLabel('Rozpoczęcie').fill('2027-03-10T12:00');
    await dialog.getByLabel('Zakończenie').fill('2027-03-09T12:00');
    await dialog.getByRole('button', { name: 'Dodaj delegację' }).click();

    await expect(dialog.getByText('Podaj miejsce delegacji.')).toBeVisible();
    await expect(
      dialog.getByText('Data zakończenia nie może być wcześniejsza niż rozpoczęcia.'),
    ).toBeVisible();
    await expect(dialog.getByLabel('Miejsce')).toBeFocused(); // fokus na pierwszym błędnym polu
  });

  test('edytuje delegację', async ({ page }) => {
    const state = await loginAs(page, USER);
    await page.getByRole('button', { name: 'Edytuj: Kraków' }).click();
    const dialog = page.getByRole('dialog', { name: 'Edytuj delegację' });
    await dialog.getByLabel('Miejsce').fill('Katowice');
    await dialog.getByRole('button', { name: 'Zapisz zmiany' }).click();

    await expect(page.getByText('Zapisano zmiany w delegacji.')).toBeVisible();
    await expect(page.getByText('Katowice').first()).toBeVisible();
    expect(state.delegations.find((d) => d.id === 'd-planned')?.miejsce).toBe('Katowice');
  });

  test('pyta o potwierdzenie przy odrzucaniu niezapisanych zmian', async ({ page }) => {
    await loginAs(page, USER);
    await page.getByRole('button', { name: 'Nowa delegacja' }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Nowa delegacja' });
    await dialog.getByLabel('Miejsce').fill('Coś');
    await dialog.getByRole('button', { name: 'Anuluj' }).click();

    const confirm = page.getByRole('dialog', { name: 'Odrzucić zmiany?' });
    await expect(confirm).toBeVisible();
    await confirm.getByRole('button', { name: 'Wróć do formularza' }).click();
    await expect(page.getByRole('dialog', { name: 'Nowa delegacja' })).toBeVisible();
  });

  test('usuwa delegację po potwierdzeniu', async ({ page }) => {
    const state = await loginAs(page, USER);
    await page.getByRole('button', { name: 'Usuń: Gdańsk' }).click();
    const confirm = page.getByRole('dialog', { name: 'Usunąć delegację?' });
    await expect(confirm).toBeVisible();
    await confirm.getByRole('button', { name: 'Usuń' }).click();

    await expect(page.getByText('Usunięto delegację.')).toBeVisible();
    await expect(page.getByText('Gdańsk')).toHaveCount(0);
    expect(state.delegations.some((d) => d.id === 'd-finished')).toBe(false);
  });

  test('Escape zamyka okno i oddaje fokus przyciskowi, który je otworzył', async ({ page }) => {
    await loginAs(page, USER);
    const opener = page.getByRole('button', { name: 'Nowa delegacja' }).first();
    await opener.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(opener).toBeFocused();
  });

  test('pobiera PDF z nazwą zbudowaną po stronie klienta', async ({ page }) => {
    await loginAs(page, USER);
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Pobierz PDF: Gdańsk' }).click();
    expect((await download).suggestedFilename()).toBe('delegacja-d-finished.pdf');
  });

  test('raport miesięczny: pusty miesiąc to komunikat, nie awaria', async ({ page }) => {
    await loginAs(page, USER);
    await page.getByRole('button', { name: 'Raport miesięczny' }).click();
    const dialog = page.getByRole('dialog', { name: 'Raport miesięczny (PDF)' });
    await dialog.getByLabel('Rok').fill('2010');
    await dialog.getByRole('button', { name: 'Pobierz raport' }).click();
    await expect(
      dialog.getByText('Brak delegacji zakończonych w wybranym miesiącu.'),
    ).toBeVisible();
  });

  test('raport miesięczny pobiera plik z poprawną nazwą', async ({ page }) => {
    await loginAs(page, USER);
    const now = new Date();
    // delegacja "Gdańsk" kończy się ~28 dni temu; wybieramy jej miesiąc
    const end = new Date(now.getTime() - 28 * 86_400_000);
    await page.getByRole('button', { name: 'Raport miesięczny' }).click();
    const dialog = page.getByRole('dialog', { name: 'Raport miesięczny (PDF)' });
    await dialog.getByLabel('Rok').fill(String(end.getFullYear()));
    await dialog.getByLabel('Miesiąc').selectOption(String(end.getMonth() + 1));
    const download = page.waitForEvent('download');
    await dialog.getByRole('button', { name: 'Pobierz raport' }).click();
    expect((await download).suggestedFilename()).toBe(
      `delegacje-${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}.pdf`,
    );
  });
});
