import { readFileSync } from 'node:fs';
import { resolve as resolvePath } from 'node:path';

import { describe, expect, it } from 'vitest';

// Vitest zwraca pusty string dla importów .css, więc czytamy plik wprost (testy działają z roota projektu).
const css = readFileSync(resolvePath(process.cwd(), 'src/shared/styles/tokens.css'), 'utf8');

type TokenMap = Map<string, string>;

function extractBlock(source: string, selector: string): string {
  const start = source.indexOf(`${selector} {`);
  if (start === -1) throw new Error(`Brak bloku ${selector}`);
  const end = source.indexOf('\n}', start);
  return source.slice(start, end);
}

function parseDeclarations(block: string): TokenMap {
  const map: TokenMap = new Map();
  for (const match of block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    const [, name, value] = match;
    if (name && value) map.set(name, value.trim());
  }
  return map;
}

function resolve(name: string, tokens: TokenMap, depth = 0): string {
  if (depth > 10) throw new Error(`Cykl w tokenach: ${name}`);
  const value = tokens.get(name);
  if (value === undefined) throw new Error(`Brak tokena ${name}`);
  const ref = /^var\((--[\w-]+)\)$/.exec(value);
  return ref?.[1] ? resolve(ref[1], tokens, depth + 1) : value;
}

function luminance(hex: string): number {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match?.[1]) throw new Error(`Oczekiwano koloru #rrggbb, dostano: ${hex}`);
  const channels = [0, 2, 4].map((i) => {
    const c = parseInt(match[1]!.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

const light = parseDeclarations(extractBlock(css, ':root'));
const dark = new Map([
  ...light,
  ...parseDeclarations(extractBlock(css, ":root[data-theme='dark']")),
]);

const surfaces = ['bg', 'surface', 'surface-raised', 'surface-sunken', 'surface-hover'] as const;
const statuses = ['info', 'success', 'warning', 'error', 'neutral'] as const;
const businessStatuses = ['planned', 'ongoing', 'finished'] as const;

/** [pierwszy plan, tło, minimalny kontrast] */
const pairs: [string, string, number][] = [
  ...surfaces.flatMap((s): [string, string, number][] => [
    ['text', s, 4.5],
    ['text-muted', s, 4.5],
    ['link', s, 4.5],
    ['accent-text', s, 4.5],
    ['danger', s, 4.5],
    ['primary', s, 3], // granica/ikona przycisku vs tło
    ['border-control', s, 3],
    ['focus-ring', s, 3],
  ]),
  ['on-primary', 'primary', 4.5],
  ['on-primary', 'primary-hover', 4.5],
  ['on-primary', 'primary-active', 4.5],
  ['on-danger', 'danger', 4.5],
  ['on-danger', 'danger-hover', 4.5],
  ['text', 'primary-subtle', 4.5],
  ['link', 'primary-subtle', 4.5],
  ...statuses.flatMap((s): [string, string, number][] => [
    [`${s}-fg`, `${s}-bg`, 4.5],
    [`${s}-border`, 'surface', 1.2], // tylko dekoracyjna ramka — tekst niesie znaczenie
  ]),
  ...businessStatuses.map((s): [string, string, number] => [
    `status-${s}-fg`,
    `status-${s}-bg`,
    4.5,
  ]),
];

describe.each([
  ['jasny', light],
  ['ciemny', dark],
] as const)('kontrast tokenów — motyw %s', (_name, tokens) => {
  it.each(pairs)('%s na %s ≥ %f:1', (fg, bg, min) => {
    const ratio = contrast(resolve(`--color-${fg}`, tokens), resolve(`--color-${bg}`, tokens));
    expect(ratio, `${fg} na ${bg} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(min);
  });
});
