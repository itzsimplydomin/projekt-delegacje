import { describe, expect, it } from 'vitest';

import { makeToken } from '@/test/helpers';

import { decodeToken } from './jwt';

describe('decodeToken', () => {
  it('czyta pełne URI claimów (format z JwtSecurityToken)', () => {
    const claims = decodeToken(makeToken({ email: 'admin@firma.pl', role: 'Admin' }));
    expect(claims).toMatchObject({ email: 'admin@firma.pl', role: 'Admin' });
    expect(claims?.expiresAt).toBeGreaterThan(Date.now());
  });

  it('czyta krótkie klucze (unique_name, role)', () => {
    expect(decodeToken(makeToken({ shortKeys: true, role: 'Admin' }))).toMatchObject({
      role: 'Admin',
    });
  });

  it('nieznana rola to zwykły użytkownik (najmniejsze uprawnienia)', () => {
    expect(decodeToken(makeToken({ role: 'SuperAdmin' }))?.role).toBe('User');
    expect(decodeToken(makeToken({ role: 'admin' }))?.role).toBe('User');
  });

  it.each(['', 'abc', 'a.b.c', 'a.%%%.c'])('zwraca null dla uszkodzonego tokenu %j', (token) => {
    expect(decodeToken(token)).toBeNull();
  });
});
