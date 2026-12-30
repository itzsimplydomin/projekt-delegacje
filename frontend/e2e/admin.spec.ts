import { expect, test } from '@playwright/test';

import { loginAs } from './helpers';
import { ADMIN } from './mockApi';

test.describe('panel administratora', () => {
  test('admin widzi delegacje wszystkich i może filtrować po pracowniku', async ({ page }) => {
    await loginAs(page, ADMIN);
    await expect(page.getByText('Poznań').first()).toBeVisible();
    await expect(page.getByText('Gdańsk').first()).toBeVisible();

    await page.getByText('Więcej filtrów i sortowanie').click();
    await page.getByLabel('Pracownik').selectOption({ label: 'Ala Nowak' });
    await expect(page.getByText('Poznań').first()).toBeVisible();
    await expect(page.getByText('Gdańsk')).toHaveCount(0);
  });

  test('admin tworzy delegację dla innego pracownika', async ({ page }) => {
    const state = await loginAs(page, ADMIN);
    await page.getByRole('button', { name: 'Nowa delegacja' }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Nowa delegacja' });
    await dialog.getByLabel('Pracownik').selectOption({ label: 'Jan Kowalski' });
    await dialog.getByLabel('Miejsce').fill('Szczecin');
    await dialog.getByRole('button', { name: 'Dodaj delegację' }).click();
    await expect(page.getByText('Dodano delegację.')).toBeVisible();
    expect(state.delegations.find((d) => d.miejsce === 'Szczecin')?.userEmail).toBe('jan@firma.pl');
  });

  test('rejestruje użytkownika z walidacją polityki haseł', async ({ page }) => {
    const state = await loginAs(page, ADMIN);
    await page.getByRole('link', { name: 'Użytkownicy' }).first().click();
    await expect(page.getByRole('heading', { name: 'Użytkownicy', level: 1 })).toBeVisible();

    await page.getByRole('button', { name: 'Nowy użytkownik' }).click();
    const dialog = page.getByRole('dialog', { name: 'Nowy użytkownik' });
    await dialog.getByLabel('Imię').fill('Ewa');
    await dialog.getByLabel('Nazwisko').fill('Zielińska');
    await dialog.getByLabel('Adres email').fill('ewa@firma.pl');
    await dialog.getByLabel('Hasło początkowe').fill('slabe');
    await dialog.getByRole('button', { name: 'Utwórz konto' }).click();
    await expect(dialog.getByText('Hasło musi mieć co najmniej 8 znaków.')).toBeVisible();

    await dialog.getByLabel('Hasło początkowe').fill('Mocne123!');
    await dialog.getByRole('button', { name: 'Utwórz konto' }).click();
    await expect(page.getByText('Utworzono konto: ewa@firma.pl.')).toBeVisible();
    await expect(page.getByText('ewa@firma.pl').first()).toBeVisible();
    expect(state.users.some((u) => u.email === 'ewa@firma.pl')).toBe(true);
  });

  test('błąd biznesowy z backendu (duplikat) trafia do formularza', async ({ page }) => {
    await loginAs(page, ADMIN);
    await page.getByRole('link', { name: 'Użytkownicy' }).first().click();
    await page.getByRole('button', { name: 'Nowy użytkownik' }).click();
    const dialog = page.getByRole('dialog', { name: 'Nowy użytkownik' });
    await dialog.getByLabel('Imię').fill('Jan');
    await dialog.getByLabel('Nazwisko').fill('Kowalski');
    await dialog.getByLabel('Adres email').fill('jan@firma.pl');
    await dialog.getByLabel('Hasło początkowe').fill('Mocne123!');
    await dialog.getByRole('button', { name: 'Utwórz konto' }).click();
    await expect(dialog.getByRole('alert')).toContainText('Użytkownik już istnieje');
  });

  test('nie pozwala usunąć własnego konta, usuwa cudze wraz z delegacjami', async ({ page }) => {
    const state = await loginAs(page, ADMIN);
    await page.getByRole('link', { name: 'Użytkownicy' }).first().click();
    await expect(
      page.getByRole('button', { name: 'Nie możesz usunąć własnego konta' }),
    ).toBeDisabled();

    await page.getByRole('button', { name: 'Usuń użytkownika: ala@firma.pl' }).click();
    await page
      .getByRole('dialog', { name: 'Usunąć użytkownika?' })
      .getByRole('button', { name: 'Usuń użytkownika' })
      .click();
    await expect(page.getByText('Usunięto użytkownika i jego delegacje.')).toBeVisible();
    expect(state.delegations.some((d) => d.userEmail === 'ala@firma.pl')).toBe(false);
  });

  test('link „Delegacje” przenosi do listy przefiltrowanej po pracowniku', async ({ page }) => {
    await loginAs(page, ADMIN);
    await page.getByRole('link', { name: 'Użytkownicy' }).first().click();
    await page.getByRole('link', { name: /Delegacje użytkownika Ala Nowak/ }).click();
    await expect(page).toHaveURL(/pracownik=ala%40firma\.pl/);
    await expect(page.getByText('Poznań').first()).toBeVisible();
    await expect(page.getByText('Gdańsk')).toHaveCount(0);
  });
});
