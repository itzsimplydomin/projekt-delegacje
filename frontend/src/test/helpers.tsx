import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { type ReactElement } from 'react';
import { MemoryRouter } from 'react-router';

import { AuthProvider } from '@/features/auth';
import { ToastProvider } from '@/shared/ui/Toast/ToastProvider';

function base64Url(value: object): string {
  return btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Token testowy w formacie backendu (pełne URI claimów, jak z `new JwtSecurityToken(claims…)`). */
export function makeToken(
  options: { email?: string; role?: string; expiresInSeconds?: number; shortKeys?: boolean } = {},
): string {
  const {
    email = 'jan@firma.pl',
    role = 'User',
    expiresInSeconds = 3600,
    shortKeys = false,
  } = options;
  const exp = Math.floor(Date.now() / 1000) + expiresInSeconds;
  const claims = shortKeys
    ? { unique_name: email, role }
    : {
        'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name': email,
        'http://schemas.microsoft.com/ws/2008/06/identity/claims/role': role,
      };
  return `${base64Url({ alg: 'HS256', typ: 'JWT' })}.${base64Url({ ...claims, exp })}.sig`;
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

export function renderWithProviders(ui: ReactElement, { route = '/' }: { route?: string } = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[route]}>
        <ToastProvider>
          <AuthProvider>{ui}</AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
