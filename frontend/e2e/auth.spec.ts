import { expect, test } from '@playwright/test';

import { loginAs } from './helpers';
import { ADMIN, mockApi, USER } from './mockApi';

test.describe('uwierzytelnianie i autoryzacja', () => {
  test('niezalogowany jest przekierowany do logowania i wraca po zalogowaniu', async ({ page }) => {
    await mockApi(page);
    await page.goto('/ustawienia');
    await expect(page).toHaveURL(/\/login\?returnTo=%2Fustawienia/);

    await page.getByLabel('Adres email').fill(USER.email);
    await page.getByLabel(/^Hasło/).fill(USER.password);
    await page.getByRole('button', { name: 'Zaloguj się' }).click();
    await expect(page).toHaveURL(/\/ustawienia$/);
    await expect(page.getByRole('heading', { name: 'Ustawienia', level: 1 })).toBeVisible();
  });

  test('złe hasło pokazuje błąd i nie zakłada sesji', async ({ page }) => {
    await mockApi(page);
    await page.goto('/login');
    await page.getByLabel('Adres email').fill(USER.email);
    await page.getByLabel(/^Hasło/).fill('zle-haslo');
    await page.getByRole('button', { name: 'Zaloguj się' }).click();

    await expect(page.getByRole('alert')).toContainText('Błędny email lub hasło.');
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText('Sesja wygasła')).toHaveCount(0);
  });

  test('walidacja formularza logowania jest po polsku i nie wysyła żądania', async ({ page }) => {
    const state = await mockApi(page);
    await page.goto('/login');
    await page.getByRole('button', { name: 'Zaloguj się' }).click();
    await expect(page.getByText('Podaj poprawny adres email.')).toBeVisible();
    await expect(page.getByText('Podaj hasło.')).toBeVisible();
    expect(state.requests).toHaveLength(0);
  });

  test('zwykły użytkownik nie widzi panelu admina i dostaje 403 pod adresem', async ({ page }) => {
    await loginAs(page, USER);
    await expect(page.getByRole('link', { name: 'Użytkownicy' })).toHaveCount(0);

    await page.goto('/uzytkownicy');
    await expect(page.getByRole('heading', { name: 'Brak dostępu' })).toBeVisible();
    await expect(page.getByText('Błąd 403')).toBeVisible();
  });

  test('nieistniejąca strona pokazuje 404', async ({ page }) => {
    await loginAs(page, USER);
    await page.goto('/nie-ma-takiej');
    await expect(page.getByRole('heading', { name: 'Nie znaleziono strony' })).toBeVisible();
  });

  test('administrator widzi panel użytkowników', async ({ page }) => {
    await loginAs(page, ADMIN);
    await expect(page.getByRole('link', { name: 'Użytkownicy' }).first()).toBeVisible();
  });

  test('wygaśnięcie sesji (401) wylogowuje i informuje użytkownika', async ({ page }) => {
    const state = await loginAs(page, USER);
    // czekamy na dane, żeby 401 nie trafił w trwające początkowe pobranie listy
    await expect(page.getByText('Gdańsk').first()).toBeVisible();
    state.expireSession = true;
    await page.reload(); // sesja wraca z sessionStorage, pierwsze żądanie dostaje 401

    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText('Sesja wygasła')).toBeVisible();
  });

  test('wylogowanie czyści sesję', async ({ page }) => {
    await loginAs(page, USER);
    await page.getByRole('button', { name: 'Wyloguj się' }).first().click();
    await expect(page).toHaveURL(/\/login$/);
    expect(await page.evaluate(() => sessionStorage.getItem('delegacje.token'))).toBeNull();

    await page.goto('/delegacje');
    await expect(page).toHaveURL(/\/login\?returnTo/);
  });

  test('odrzuca zewnętrzny returnTo (open redirect)', async ({ page }) => {
    await mockApi(page);
    await page.goto('/login?returnTo=https%3A%2F%2Fevil.example');
    await page.getByLabel('Adres email').fill(USER.email);
    await page.getByLabel(/^Hasło/).fill(USER.password);
    await page.getByRole('button', { name: 'Zaloguj się' }).click();
    await expect(page).toHaveURL(/localhost:4173\/delegacje/);
  });
});
