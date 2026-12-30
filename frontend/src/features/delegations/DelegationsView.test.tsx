import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { sessionStore } from '@/features/auth';
import { nowWallClock } from '@/shared/lib/wallClock';
import { jsonResponse, makeToken, renderWithProviders } from '@/test/helpers';

import { DelegationsView } from './DelegationsView';

const fetchMock = vi.fn<typeof fetch>();

const row = (id: string, miejsce: string, start: string, end: string, extra: object = {}) => ({
  id,
  userEmail: 'jan@firma.pl',
  pracownikImie: 'Jan',
  pracownikNazwisko: 'Kowalski',
  miejsce,
  dataRozpoczecia: `${start}:00Z`,
  dataZakonczenia: `${end}:00Z`,
  uwagi: '',
  ...extra,
});

// Domyślnie lista pokazuje bieżący miesiąc, więc dane testowe muszą w nim leżeć (dni 1–12 istnieją w każdym).
const MONTH = nowWallClock().slice(0, 7);
const [YEAR, MM] = MONTH.split('-');

const DATA = [
  row('1', 'Gdańsk', `${MONTH}-10T08:00`, `${MONTH}-12T18:00`),
  row('2', 'Łódź', `${MONTH}-01T08:00`, `${MONTH}-02T18:00`, { uwagi: 'Targi' }),
];

const OLD = row('3', 'Poznań', '2020-01-10T08:00', '2020-01-11T18:00');

beforeEach(() => {
  sessionStore.start(makeToken());
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: true, // szeroki ekran: tabela
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
});

afterEach(() => {
  fetchMock.mockReset();
  sessionStore.reset();
  vi.unstubAllGlobals();
});

describe('DelegationsView', () => {
  it('pokazuje szkielet ładowania z komunikatem statusu', () => {
    fetchMock.mockReturnValue(new Promise(() => undefined));
    renderWithProviders(<DelegationsView isAdmin={false} />);
    expect(screen.getByRole('status')).toHaveTextContent('Ładowanie delegacji');
  });

  it('wyświetla listę w tabeli z poprawnym formatem dat (bez przesunięcia strefy)', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(jsonResponse(DATA)));
    renderWithProviders(<DelegationsView isAdmin={false} />);
    const table = await screen.findByRole('table', { name: 'Lista delegacji' });
    expect(within(table).getByText('Gdańsk')).toBeInTheDocument();
    expect(within(table).getByText(`10.${MM}.${YEAR} 08:00`)).toBeInTheDocument();
    expect(within(table).queryByText('Zakończona')).not.toBeInTheDocument();
    // 2 doby + 10 h → 2×45 + 45; 1 doba + 10 h → 45 + 45 (jak w PDF)
    expect(within(table).getByText(/^135,00\s*zł$/)).toBeInTheDocument();
    expect(within(table).getByText(/^90,00\s*zł$/)).toBeInTheDocument();
  });

  it('domyślnie pokazuje tylko bieżący miesiąc; pusty zakres dat pokazuje wszystkie', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(jsonResponse([...DATA, OLD])));
    const { unmount } = renderWithProviders(<DelegationsView isAdmin={false} />);
    const table = await screen.findByRole('table', { name: 'Lista delegacji' });
    expect(within(table).getByText('Gdańsk')).toBeInTheDocument();
    expect(within(table).queryByText('Poznań')).not.toBeInTheDocument();
    unmount();

    renderWithProviders(<DelegationsView isAdmin={false} />, { route: '/delegacje?od=&do=' });
    expect(await screen.findByText('Poznań')).toBeInTheDocument();
  });

  it('pusta lista zachęca do dodania pierwszej delegacji', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(jsonResponse([])));
    renderWithProviders(<DelegationsView isAdmin={false} />);
    expect(await screen.findByRole('heading', { name: 'Brak delegacji' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Nowa delegacja' }).length).toBeGreaterThan(0);
  });

  it('błąd pobierania pokazuje komunikat i pozwala ponowić', async () => {
    fetchMock.mockResolvedValueOnce(new Response('x', { status: 500 }));
    renderWithProviders(<DelegationsView isAdmin={false} />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Nie udało się pobrać delegacji');
    expect(screen.getByRole('alert')).not.toHaveTextContent('x ');

    fetchMock.mockImplementation(() => Promise.resolve(jsonResponse(DATA)));
    await userEvent.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }));
    expect(await screen.findByRole('table')).toBeInTheDocument();
  });

  it('kafelek „Suma diet” liczy tylko delegacje po filtrach', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(jsonResponse([...DATA, OLD])));
    const { unmount } = renderWithProviders(<DelegationsView isAdmin={false} />);
    // domyślnie bieżący miesiąc: 135 (Gdańsk) + 90 (Łódź)
    const tile = await screen.findByRole('region', { name: 'Suma diet' });
    expect(within(tile).getByText(/^225,00\s*zł$/)).toBeInTheDocument();
    expect(within(tile).getByText(/z 2 delegacji/)).toBeInTheDocument();
    unmount();

    // wyszukiwanie zawęża sumę do jednej delegacji
    const { unmount: unmountSearch } = renderWithProviders(<DelegationsView isAdmin={false} />, {
      route: '/delegacje?q=Gda%C5%84sk',
    });
    const searched = await screen.findByRole('region', { name: 'Suma diet' });
    expect(within(searched).getByText(/^135,00\s*zł$/)).toBeInTheDocument();
    unmountSearch();

    // wyczyszczony zakres dat obejmuje też starą delegację (+90)
    renderWithProviders(<DelegationsView isAdmin={false} />, { route: '/delegacje?od=&do=' });
    const all = await screen.findByRole('region', { name: 'Suma diet' });
    expect(within(all).getByText(/^315,00\s*zł$/)).toBeInTheDocument();
  });

  it('brak wyników filtra pokazuje osobny stan i pozwala wyczyścić filtry', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(jsonResponse(DATA)));
    renderWithProviders(<DelegationsView isAdmin={false} />, { route: '/delegacje?q=nieistnieje' });
    expect(await screen.findByRole('heading', { name: 'Brak wyników' })).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('button', { name: 'Wyczyść filtry' })[0]!);
    expect(await screen.findByRole('table')).toBeInTheDocument();
  });

  it('usuwa delegację dopiero po potwierdzeniu', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(jsonResponse(DATA)));
    renderWithProviders(<DelegationsView isAdmin={false} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Usuń: Gdańsk' }));
    expect(fetchMock.mock.calls.filter(([, init]) => init?.method === 'DELETE')).toHaveLength(0);

    fetchMock.mockImplementation(() => Promise.resolve(jsonResponse({ success: true })));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Usuń' }));
    await waitFor(() => {
      const deletes = fetchMock.mock.calls.filter(([, init]) => init?.method === 'DELETE');
      expect(deletes).toHaveLength(1);
      expect(deletes[0]![0]).toBe('http://api.test/api/delegacje/1');
    });
  });

  it('nie pokazuje kolumny pracownika zwykłemu użytkownikowi, a administratorowi tak', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(jsonResponse(DATA)));
    const { unmount } = renderWithProviders(<DelegationsView isAdmin={false} />);
    await screen.findByRole('table');
    expect(screen.queryByRole('columnheader', { name: /Pracownik/ })).not.toBeInTheDocument();
    unmount();

    renderWithProviders(<DelegationsView isAdmin />);
    await screen.findByRole('table');
    expect(screen.getByRole('columnheader', { name: /Pracownik/ })).toBeInTheDocument();
  });
});
