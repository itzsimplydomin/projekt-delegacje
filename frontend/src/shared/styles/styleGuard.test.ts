import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * Strażnik Design Systemu: wartości wizualne żyją w tokens.css, a komponenty tylko je konsumują.
 * Dzięki temu zmiana motywu/skali jest jednym edytowanym plikiem, a nie polowaniem na liczby.
 */
const SRC = resolve(process.cwd(), 'src');
const TOKENS_FILE = join('shared', 'styles', 'tokens.css');
const ALLOWED_MEDIA = new Set([
  '(min-width: 40rem)',
  '(min-width: 48rem)',
  '(min-width: 64rem)',
  '(min-width: 80rem)',
  '(min-width: 100rem)',
  '(prefers-reduced-motion: reduce)',
  '(pointer: coarse)',
  '(hover: hover)',
]);

function listCss(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.css'))
    .map((entry) => join(entry.parentPath, entry.name));
}

const files = listCss(SRC)
  .map((path) => ({ path, name: relative(SRC, path), text: readFileSync(path, 'utf8') }))
  .filter((file) => file.name !== TOKENS_FILE);

/** Usuwa komentarze, żeby ich treść nie dawała fałszywych alarmów. */
const strip = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');

describe('Design System — brak przypadkowych wartości w CSS', () => {
  it('znajduje pliki CSS do sprawdzenia', () => {
    expect(files.length).toBeGreaterThan(5);
  });

  describe.each(files)('$name', ({ text }) => {
    const css = strip(text);

    it('nie używa surowych kolorów (hex, rgb, hsl)', () => {
      expect(css).not.toMatch(/#[0-9a-f]{3,8}\b(?![\w-])/i);
      expect(css).not.toMatch(/\b(rgb|rgba|hsl|hsla)\(/i);
    });

    it('z-index tylko z tokena', () => {
      for (const [, value] of css.matchAll(/z-index\s*:\s*([^;]+);/g)) {
        expect(value?.trim()).toMatch(/^var\(--z-/);
      }
    });

    it('nie używa pikseli poza cienkimi liniami 1px/2px', () => {
      const offenders = [...css.matchAll(/(-?\d*\.?\d+)px\b/g)]
        .map((m) => m[0])
        .filter((v) => !['1px', '-1px', '2px'].includes(v));
      expect(offenders).toEqual([]);
    });

    it('breakpointy tylko z systemu (rem) i znane media features', () => {
      for (const [, query] of css.matchAll(/@media\s+([^{]+)\{/g)) {
        expect(ALLOWED_MEDIA.has(query?.trim() ?? '')).toBe(true);
      }
    });
  });
});
