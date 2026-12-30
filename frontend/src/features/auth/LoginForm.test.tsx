import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { jsonResponse, makeToken, renderWithProviders } from '@/test/helpers';

import { LoginForm } from './LoginForm';
import { sessionStore } from './sessionStore';

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  sessionStore.reset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

async function fillAndSubmit(email: string, password: string) {
  await userEvent.type(screen.getByLabelText(/Adres email/), email);
  await userEvent.type(screen.getByLabelText(/^Hasło/), password);
  await userEvent.click(screen.getByRole('button', { name: 'Zaloguj się' }));
}

describe('LoginForm', () => {
  it('waliduje pola przed wysłaniem i nie wywołuje API', async () => {
    renderWithProviders(<LoginForm />);
    await userEvent.click(screen.getByRole('button', { name: 'Zaloguj się' }));
    expect(await screen.findByText('Podaj poprawny adres email.')).toBeInTheDocument();
    expect(screen.getByText('Podaj hasło.')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('loguje i zakłada sesję z tokenu', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ token: makeToken({ email: 'ala@firma.pl', role: 'Admin' }) }),
    );
    renderWithProviders(<LoginForm />);
    await fillAndSubmit('ala@firma.pl', 'Tajne123!');

    await waitFor(() => {
      expect(sessionStore.getSnapshot().session).toMatchObject({
        email: 'ala@firma.pl',
        role: 'Admin',
      });
    });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('http://api.test/api/auth/login');
    expect(new Headers(init?.headers).has('Authorization')).toBe(false); // logowanie jest anonimowe
  });

  it('401 przy logowaniu to błędne dane — nie "sesja wygasła" i nie wylogowuje', async () => {
    fetchMock.mockResolvedValue(new Response('Błędny email lub hasło', { status: 401 }));
    renderWithProviders(<LoginForm />);
    await fillAndSubmit('ala@firma.pl', 'zle');

    expect(await screen.findByRole('alert')).toHaveTextContent('Błędny email lub hasło.');
    expect(sessionStore.getSnapshot().session).toBeNull();
    expect(sessionStore.getSnapshot().endReason).toBeNull();
  });

  it('błąd sieci pokazuje przyjazny komunikat', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    renderWithProviders(<LoginForm />);
    await fillAndSubmit('ala@firma.pl', 'Tajne123!');
    expect(await screen.findByRole('alert')).toHaveTextContent(/Brak połączenia/);
  });

  it('blokuje przycisk w trakcie logowania (brak podwójnego wysłania)', async () => {
    let resolveFetch!: (r: Response) => void;
    fetchMock.mockReturnValue(new Promise<Response>((resolve) => (resolveFetch = resolve)));
    renderWithProviders(<LoginForm />);
    await fillAndSubmit('ala@firma.pl', 'Tajne123!');

    const button = await screen.findByRole('button', { name: 'Zaloguj się' });
    await waitFor(() => {
      expect(button).toBeDisabled();
    });
    resolveFetch(jsonResponse({ token: makeToken() }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledOnce();
    });
  });
});
