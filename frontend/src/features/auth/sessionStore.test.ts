import { beforeEach, describe, expect, it } from 'vitest';

import { makeToken } from '@/test/helpers';

import { sessionStore } from './sessionStore';

beforeEach(() => {
  sessionStore.reset();
});

describe('sessionStore', () => {
  it('rozpoczyna sesję z ważnego tokenu i zapisuje go w sessionStorage', () => {
    const token = makeToken({ role: 'Admin' });
    expect(sessionStore.start(token)).toBe(true);
    expect(sessionStore.getSnapshot().session).toMatchObject({
      email: 'jan@firma.pl',
      role: 'Admin',
    });
    expect(sessionStorage.getItem('delegacje.token')).toBe(token);
  });

  it('odrzuca wygasły token', () => {
    expect(sessionStore.start(makeToken({ expiresInSeconds: -10 }))).toBe(false);
    expect(sessionStore.getSnapshot().session).toBeNull();
  });

  it('odrzuca token nieczytelny', () => {
    expect(sessionStore.start('nie-jwt')).toBe(false);
  });

  it('end czyści token z pamięci i storage oraz zapisuje powód', () => {
    sessionStore.start(makeToken());
    sessionStore.end('expired');
    expect(sessionStore.getToken()).toBeNull();
    expect(sessionStorage.getItem('delegacje.token')).toBeNull();
    expect(sessionStore.getSnapshot().endReason).toBe('expired');
  });

  it('powiadamia subskrybentów', () => {
    let calls = 0;
    const unsubscribe = sessionStore.subscribe(() => calls++);
    sessionStore.start(makeToken());
    sessionStore.end('logout');
    unsubscribe();
    sessionStore.start(makeToken());
    expect(calls).toBe(2);
  });
});
