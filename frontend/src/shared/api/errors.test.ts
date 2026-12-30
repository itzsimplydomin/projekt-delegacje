import { describe, expect, it } from 'vitest';

import { ApiError, normalizeFieldKey, parseErrorResponse, sanitizeServerText } from './errors';

function response(status: number, body: string, contentType: string): Response {
  return new Response(body, { status, headers: { 'content-type': contentType } });
}

describe('parseErrorResponse', () => {
  it('używa krótkiego tekstu biznesowego z 400', async () => {
    const error = await parseErrorResponse(response(400, 'Użytkownik już istnieje', 'text/plain'));
    expect(error.kind).toBe('validation');
    expect(error.userMessage).toBe('Użytkownik już istnieje');
  });

  it('nie ujawnia stack trace zwróconego przez register', async () => {
    const trace =
      'System.Exception: boom\n   at DelegacjaAPI.Controllers.AdminController.Register() in /src/Admin.cs:line 12';
    const error = await parseErrorResponse(response(400, trace, 'text/plain'));
    expect(error.userMessage).not.toContain('Exception');
    expect(error.userMessage).toMatch(/nieprawidłowe/i);
  });

  it('mapuje ValidationProblemDetails na pola formularza', async () => {
    const body = JSON.stringify({
      title: 'One or more validation errors occurred.',
      errors: { Miejsce: ['Pole Miejsce jest wymagane'], '$.dataRozpoczecia': ['Zły format'] },
    });
    const error = await parseErrorResponse(response(400, body, 'application/problem+json'));
    expect(error.fieldErrors).toEqual({
      miejsce: 'Pole Miejsce jest wymagane',
      dataRozpoczecia: 'Zły format',
    });
  });

  it('obsługuje pusty 403 z Forbid()', async () => {
    const error = await parseErrorResponse(new Response(null, { status: 403 }));
    expect(error).toBeInstanceOf(ApiError);
    expect(error.kind).toBe('forbidden');
  });

  it('nie cytuje treści błędów 5xx', async () => {
    const error = await parseErrorResponse(response(500, 'Sekretna ścieżka serwera', 'text/plain'));
    expect(error.kind).toBe('server');
    expect(error.userMessage).not.toContain('Sekretna');
  });

  it('rozpoznaje 401 i 404', async () => {
    expect((await parseErrorResponse(new Response(null, { status: 401 }))).kind).toBe(
      'unauthorized',
    );
    expect((await parseErrorResponse(new Response(null, { status: 404 }))).kind).toBe('not-found');
  });
});

describe('sanitizeServerText', () => {
  it.each(['', 'a\nb', '<html>błąd</html>', '{"x":1}', 'x'.repeat(201)])('odrzuca %j', (input) => {
    expect(sanitizeServerText(input)).toBeNull();
  });
  it('zdejmuje cudzysłowy JSON-owego stringa', () => {
    expect(sanitizeServerText('"Brak delegacji"')).toBe('Brak delegacji');
  });
});

describe('normalizeFieldKey', () => {
  it.each([
    ['Miejsce', 'miejsce'],
    ['$.dataRozpoczecia', 'dataRozpoczecia'],
    ['request.UserEmail', 'userEmail'],
  ])('%s → %s', (input, expected) => {
    expect(normalizeFieldKey(input)).toBe(expected);
  });
});
