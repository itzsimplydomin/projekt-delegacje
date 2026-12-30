import { randomUUID } from 'node:crypto';

import { type Page, type Route } from '@playwright/test';

/** Adres API używany w buildzie E2E (.env.e2e). */
export const API = 'http://localhost:5111';

export interface MockUser {
  email: string;
  imie: string;
  nazwisko: string;
  rola: 'Admin' | 'User';
  password: string;
}

export interface MockDelegation {
  id: string;
  userEmail: string;
  pracownikImie: string;
  pracownikNazwisko: string;
  miejsce: string;
  dataRozpoczecia: string;
  dataZakonczenia: string;
  uwagi: string;
}

export interface MockState {
  users: MockUser[];
  delegations: MockDelegation[];
  /** Najbliższe żądanie z tokenem zwróci 401 (symulacja wygaśnięcia sesji). */
  expireSession: boolean;
  requests: string[];
}

export const ADMIN = { email: 'admin@firma.pl', password: 'Admin123!' } as const;
export const USER = { email: 'jan@firma.pl', password: 'User123!' } as const;

const pad = (n: number) => String(n).padStart(2, '0');
/** Lokalny czas ścienny przesunięty o `days` dni, w formacie, jaki zwraca backend (z sufiksem Z). */
function wall(days: number, hour = 8): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(hour)}:00:00Z`;
}

export function seed(): MockState {
  const jan = { userEmail: USER.email, pracownikImie: 'Jan', pracownikNazwisko: 'Kowalski' };
  const ala = { userEmail: 'ala@firma.pl', pracownikImie: 'Ala', pracownikNazwisko: 'Nowak' };
  return {
    expireSession: false,
    requests: [],
    users: [
      {
        email: ADMIN.email,
        imie: 'Adam',
        nazwisko: 'Admin',
        rola: 'Admin',
        password: ADMIN.password,
      },
      {
        email: USER.email,
        imie: 'Jan',
        nazwisko: 'Kowalski',
        rola: 'User',
        password: USER.password,
      },
      { email: 'ala@firma.pl', imie: 'Ala', nazwisko: 'Nowak', rola: 'User', password: 'User123!' },
    ],
    delegations: [
      {
        id: 'd-finished',
        ...jan,
        miejsce: 'Gdańsk',
        dataRozpoczecia: wall(-30),
        dataZakonczenia: wall(-28, 18),
        uwagi: 'Targi morskie',
      },
      {
        id: 'd-ongoing',
        ...jan,
        miejsce: 'Łódź',
        dataRozpoczecia: wall(-1),
        dataZakonczenia: wall(1, 18),
        uwagi: '',
      },
      {
        id: 'd-planned',
        ...jan,
        miejsce: 'Kraków',
        dataRozpoczecia: wall(30),
        dataZakonczenia: wall(31, 16),
        uwagi: 'Szkolenie',
      },
      {
        id: 'd-ala',
        ...ala,
        miejsce: 'Poznań',
        dataRozpoczecia: wall(10),
        dataZakonczenia: wall(11, 16),
        uwagi: '',
      },
    ],
  };
}

const b64url = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');

/** Token w formacie backendu: pełne URI claimów (jak z `new JwtSecurityToken(claims…)`). */
function makeToken(user: MockUser): string {
  const claims = {
    'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name': user.email,
    'http://schemas.microsoft.com/ws/2008/06/identity/claims/role': user.rola,
    exp: Math.floor(Date.now() / 1000) + 3600,
  };
  return `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url(claims)}.signature`;
}

function currentUser(state: MockState, route: Route): MockUser | null {
  const header = route.request().headers().authorization;
  const token = header?.replace(/^Bearer /, '');
  if (!token) return null;
  try {
    const payload = JSON.parse(
      Buffer.from(token.split('.')[1] ?? '', 'base64url').toString(),
    ) as Record<string, string>;
    const email = payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'];
    return state.users.find((u) => u.email === email) ?? null;
  } catch {
    return null;
  }
}

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'GET,POST,PUT,DELETE,OPTIONS',
};

const json = (route: Route, body: unknown, status = 200) =>
  route.fulfill({
    status,
    headers: CORS,
    contentType: 'application/json',
    body: JSON.stringify(body),
  });
const text = (route: Route, body: string, status: number) =>
  route.fulfill({ status, headers: CORS, contentType: 'text/plain; charset=utf-8', body });
const empty = (route: Route, status: number) => route.fulfill({ status, headers: CORS });

const publicUser = ({ email, imie, nazwisko, rola }: MockUser) => ({ email, imie, nazwisko, rola });

/** Stanowy mock DelegacjaAPI zgodny z kontraktem backendu (kody, kształty błędów, reguły uprawnień). */
export async function mockApi(page: Page, state: MockState = seed()): Promise<MockState> {
  await page.route(`${API}/**`, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    const method = request.method();
    state.requests.push(`${method} ${path}${url.search}`);

    if (method === 'OPTIONS') return empty(route, 204);

    if (path === '/api/auth/login' && method === 'POST') {
      const body = request.postDataJSON() as { email: string; password: string };
      const user = state.users.find(
        (u) => u.email === body.email.toLowerCase() && u.password === body.password,
      );
      return user
        ? json(route, { token: makeToken(user) })
        : text(route, 'Błędny email lub hasło', 401);
    }

    const me = currentUser(state, route);
    if (!me || state.expireSession) {
      state.expireSession = false;
      return empty(route, 401);
    }
    const isAdmin = me.rola === 'Admin';

    if (path === '/api/auth/change-password' && method === 'POST') {
      const body = request.postDataJSON() as { currentPassword: string; newPassword: string };
      if (body.currentPassword !== me.password)
        return text(route, 'Aktualne hasło jest nieprawidłowe', 400);
      me.password = body.newPassword;
      return json(route, { success: true });
    }

    if (path === '/api/delegacje' && method === 'GET') {
      return json(
        route,
        isAdmin ? state.delegations : state.delegations.filter((d) => d.userEmail === me.email),
      );
    }

    if (path === '/api/delegacje' && method === 'POST') {
      const body = request.postDataJSON() as Partial<MockDelegation> & { userEmail?: string };
      if (!body.miejsce) {
        return json(
          route,
          {
            title: 'One or more validation errors occurred.',
            errors: { Miejsce: ['The Miejsce field is required.'] },
          },
          400,
        );
      }
      if ((body.dataRozpoczecia ?? '') > (body.dataZakonczenia ?? ''))
        return text(route, 'Niepoprawny zakres dat', 400);
      const owner =
        isAdmin && body.userEmail ? state.users.find((u) => u.email === body.userEmail) : me;
      if (!owner) return text(route, 'Użytkownik nie istnieje', 400);
      const id = randomUUID();
      state.delegations.push({
        id,
        userEmail: owner.email,
        pracownikImie: owner.imie,
        pracownikNazwisko: owner.nazwisko,
        miejsce: body.miejsce,
        // backend zapisuje wartość bez konwersji i zwraca ją z sufiksem Z
        dataRozpoczecia: `${body.dataRozpoczecia}Z`,
        dataZakonczenia: `${body.dataZakonczenia}Z`,
        uwagi: body.uwagi ?? '',
      });
      return json(route, { success: true, id });
    }

    if (path === '/api/delegacje/monthly-pdf' && method === 'POST') {
      const year = Number(url.searchParams.get('year'));
      const month = Number(url.searchParams.get('month'));
      const wanted = isAdmin ? url.searchParams.get('userEmail') : me.email;
      const matches = state.delegations.filter(
        (d) =>
          d.dataZakonczenia.startsWith(`${year}-${pad(month)}`) &&
          (!wanted || d.userEmail === wanted),
      );
      if (matches.length === 0) return text(route, 'Brak delegacji', 404);
      return route.fulfill({
        status: 200,
        headers: CORS,
        contentType: 'application/pdf',
        body: Buffer.from('%PDF-1.4 mock'),
      });
    }

    const delegationMatch = /^\/api\/delegacje\/([^/]+)(\/pdf)?$/.exec(path);
    if (delegationMatch) {
      const target = state.delegations.find((d) => d.id === delegationMatch[1]);
      if (!target) return empty(route, 404);
      if (!isAdmin && target.userEmail !== me.email) return empty(route, 403); // Forbid() = pusta odpowiedź
      if (delegationMatch[2] && method === 'POST') {
        return route.fulfill({
          status: 200,
          headers: CORS,
          contentType: 'application/pdf',
          body: Buffer.from('%PDF-1.4 mock'),
        });
      }
      if (method === 'PUT') {
        const body = request.postDataJSON() as Partial<MockDelegation>;
        Object.assign(target, {
          miejsce: body.miejsce ?? target.miejsce,
          dataRozpoczecia: body.dataRozpoczecia
            ? `${body.dataRozpoczecia}Z`
            : target.dataRozpoczecia,
          dataZakonczenia: body.dataZakonczenia
            ? `${body.dataZakonczenia}Z`
            : target.dataZakonczenia,
          uwagi: body.uwagi ?? target.uwagi,
        });
        return json(route, { success: true });
      }
      if (method === 'DELETE') {
        state.delegations = state.delegations.filter((d) => d !== target);
        return json(route, { success: true });
      }
    }

    // --- admin ---
    if (path.startsWith('/api/admin/')) {
      if (!isAdmin) return empty(route, 403);

      if (path === '/api/admin/users' && method === 'GET')
        return json(route, state.users.map(publicUser));

      if (path === '/api/admin/register' && method === 'POST') {
        const body = request.postDataJSON() as MockUser & { rola: 'Admin' | 'User' };
        if (state.users.some((u) => u.email === body.email.toLowerCase()))
          return text(route, 'Użytkownik już istnieje', 400);
        const user = { ...body, email: body.email.toLowerCase() };
        state.users.push(user);
        return json(route, { success: true, message: 'Konto utworzone', user: publicUser(user) });
      }

      const userMatch = /^\/api\/admin\/users\/([^/]+)(\/reset-password)?$/.exec(path);
      if (userMatch) {
        const email = decodeURIComponent(userMatch[1] ?? '').toLowerCase();
        const target = state.users.find((u) => u.email === email);
        if (!target) return text(route, 'Użytkownik nie istnieje', 404);
        if (userMatch[2] && method === 'POST') {
          target.password = (request.postDataJSON() as { newPassword: string }).newPassword;
          return json(route, {
            success: true,
            message: `Hasło użytkownika ${email} zostało zresetowane`,
          });
        }
        if (method === 'DELETE') {
          if (email === me.email) return text(route, 'Nie możesz usunąć samego siebie', 400);
          state.users = state.users.filter((u) => u !== target);
          state.delegations = state.delegations.filter((d) => d.userEmail !== email);
          return json(route, {
            success: true,
            message: 'Użytkownik i jego delegacje zostały usunięte',
          });
        }
      }
    }

    return empty(route, 404);
  });
  return state;
}
