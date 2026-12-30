import { describe, expect, it } from 'vitest';

import { safeRedirectPath } from './safeRedirect';

describe('safeRedirectPath', () => {
  it.each(['/', '/delegacje', '/delegacje?q=gdansk', '/admin/uzytkownicy'])(
    'przepuszcza %s',
    (path) => {
      expect(safeRedirectPath(path)).toBe(path);
    },
  );

  it.each([
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    'javascript:alert(1)',
    'delegacje',
    '/login',
    '/login?returnTo=%2F',
    '/ok\nLocation: x',
    '',
    null,
    undefined,
  ])('odrzuca %j', (path) => {
    expect(safeRedirectPath(path)).toBe('/');
  });
});
