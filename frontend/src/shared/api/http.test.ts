import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { ApiError } from './errors';
import { configureHttp, requestBlob, requestJson } from './http';
import { shouldRetryQuery } from './queryClient';

const fetchMock = vi.fn<typeof fetch>();
const onUnauthorized = vi.fn();
const schema = z.object({ ok: z.boolean() });

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  configureHttp({ getToken: () => 'secret-token', onUnauthorized });
});

afterEach(() => {
  fetchMock.mockReset();
  onUnauthorized.mockReset();
  vi.unstubAllGlobals();
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe('requestJson', () => {
  it('dołącza nagłówek Bearer i buduje adres z konfiguracji', async () => {
    fetchMock.mockResolvedValue(json({ ok: true }));
    await requestJson('/api/x', schema, { query: { year: 2026, skip: undefined } });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('http://api.test/api/x?year=2026');
    expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer secret-token');
    expect(init?.credentials).toBe('omit'); // brak ciasteczek = brak CSRF
  });

  it('żądanie anonimowe nie wysyła tokenu', async () => {
    fetchMock.mockResolvedValue(json({ ok: true }));
    await requestJson('/api/auth/login', schema, { anonymous: true });
    expect(new Headers(fetchMock.mock.calls[0]![1]?.headers).has('Authorization')).toBe(false);
  });

  it('401 kończy sesję tylko dla żądań uwierzytelnionych', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 401 }));
    await expect(requestJson('/api/x', schema)).rejects.toMatchObject({ kind: 'unauthorized' });
    expect(onUnauthorized).toHaveBeenCalledOnce();

    onUnauthorized.mockReset();
    await expect(requestJson('/api/auth/login', schema, { anonymous: true })).rejects.toMatchObject(
      { kind: 'unauthorized' },
    );
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('błąd sieci to ApiError("network")', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(requestJson('/api/x', schema)).rejects.toMatchObject({ kind: 'network' });
  });

  it('anulowanie przez wywołującego przechodzi bez zamiany na błąd sieci', async () => {
    const controller = new AbortController();
    const abort = new DOMException('Aborted', 'AbortError');
    fetchMock.mockImplementation(() => {
      controller.abort();
      return Promise.reject(abort);
    });
    await expect(requestJson('/api/x', schema, { signal: controller.signal })).rejects.toBe(abort);
  });

  it('odpowiedź niezgodna ze schematem to błąd kontraktu, a nie surowe dane', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    fetchMock.mockResolvedValue(json({ ok: 'tak' }));
    await expect(requestJson('/api/x', schema)).rejects.toMatchObject({ kind: 'contract' });
    consoleError.mockRestore();
  });

  it('niepoprawny JSON w odpowiedzi 200 to błąd kontraktu', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 200 }));
    await expect(requestJson('/api/x', schema)).rejects.toMatchObject({ kind: 'contract' });
  });
});

describe('requestBlob', () => {
  it('zwraca plik i rzuca ApiError dla 404', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response('%PDF', { status: 200, headers: { 'content-type': 'application/pdf' } }),
    );
    expect(await requestBlob('/api/x/pdf', { method: 'POST' })).toBeInstanceOf(Blob);

    fetchMock.mockResolvedValueOnce(new Response('Brak delegacji', { status: 404 }));
    await expect(requestBlob('/api/x/pdf')).rejects.toMatchObject({
      kind: 'not-found',
      userMessage: 'Brak delegacji',
    });
  });
});

describe('shouldRetryQuery', () => {
  it('ponawia tylko błędy sieci i 5xx, maksymalnie dwa razy', () => {
    expect(shouldRetryQuery(0, new ApiError('network'))).toBe(true);
    expect(shouldRetryQuery(1, new ApiError('server'))).toBe(true);
    expect(shouldRetryQuery(2, new ApiError('server'))).toBe(false);
  });

  it.each(['unauthorized', 'forbidden', 'not-found', 'validation', 'contract'] as const)(
    'nie ponawia %s',
    (kind) => {
      expect(shouldRetryQuery(0, new ApiError(kind))).toBe(false);
    },
  );

  it('nie ponawia nieznanych błędów', () => {
    expect(shouldRetryQuery(0, new Error('boom'))).toBe(false);
  });
});
