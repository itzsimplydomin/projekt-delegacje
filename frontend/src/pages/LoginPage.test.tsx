import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { RequireAuth, sessionStore, useAuth } from '@/features/auth';
import { jsonResponse, makeToken, renderWithProviders } from '@/test/helpers';

import { LoginPage } from './LoginPage';

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  sessionStore.reset();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

function Where() {
  const { pathname, search } = useLocation();
  return <p data-testid="where">{`${pathname}${search}`}</p>;
}

function Protected() {
  const { signOut } = useAuth();
  return (
    <>
      <Where />
      <button
        type="button"
        onClick={() => {
          signOut();
        }}
      >
        wyloguj
      </button>
    </>
  );
}

const routes = (
  <Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route element={<RequireAuth />}>
      <Route path="/" element={<Protected />} />
      <Route path="/ustawienia" element={<Protected />} />
    </Route>
  </Routes>
);

async function submitLogin() {
  await userEvent.type(screen.getByLabelText(/Adres email/), 'jan@firma.pl');
  await userEvent.type(screen.getByLabelText(/^Hasło/), 'Tajne123!');
  await userEvent.click(screen.getByRole('button', { name: 'Zaloguj się' }));
}

describe('przekierowania po logowaniu i wylogowaniu', () => {
  it('po zalogowaniu wraca na stronę z returnTo (regresja: wcześniej zawsze trafiało na "/")', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ token: makeToken() }));
    renderWithProviders(routes, { route: '/login?returnTo=%2Fustawienia' });
    await submitLogin();
    expect(await screen.findByTestId('where')).toHaveTextContent('/ustawienia');
  });

  it('ignoruje zewnętrzny returnTo i ląduje na stronie głównej', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ token: makeToken() }));
    renderWithProviders(routes, { route: '/login?returnTo=https%3A%2F%2Fevil.example' });
    await submitLogin();
    expect(await screen.findByTestId('where')).toHaveTextContent('/');
  });

  it('niezalogowany jest odsyłany do logowania z returnTo', async () => {
    renderWithProviders(routes, { route: '/ustawienia' });
    expect(await screen.findByRole('button', { name: 'Zaloguj się' })).toBeInTheDocument();
  });

  it('po świadomym wylogowaniu adres logowania nie zawiera returnTo (regresja)', async () => {
    sessionStore.start(makeToken());
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<Where />} />
        <Route element={<RequireAuth />}>
          <Route path="/ustawienia" element={<Protected />} />
        </Route>
      </Routes>,
      { route: '/ustawienia' },
    );
    await userEvent.click(await screen.findByRole('button', { name: 'wyloguj' }));
    await waitFor(() => {
      expect(screen.getByTestId('where')).toHaveTextContent(/^\/login$/);
    });
  });
});
