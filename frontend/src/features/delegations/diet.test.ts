import { describe, expect, it } from 'vitest';

import { calculateDiet, sumDiets } from './diet';

const d = (s: string, e: string) => calculateDiet(s, e);

describe('sumDiets', () => {
  it('sumuje diety wielu delegacji; pusta lista daje 0', () => {
    expect(sumDiets([])).toBe(0);
    expect(
      sumDiets([
        { dataRozpoczecia: '2026-05-01T08:00', dataZakonczenia: '2026-05-01T16:00' }, // 22,50
        { dataRozpoczecia: '2026-05-01T08:00', dataZakonczenia: '2026-05-02T08:00' }, // 45
        { dataRozpoczecia: '2026-05-01T08:00', dataZakonczenia: '2026-05-01T10:00' }, // 0
      ]),
    ).toBe(67.5);
  });
});

describe('calculateDiet (jak backendowe PDF-y)', () => {
  it('0 dla końca <= początku', () => {
    expect(d('2026-05-01T08:00', '2026-05-01T08:00')).toBe(0);
    expect(d('2026-05-01T10:00', '2026-05-01T08:00')).toBe(0);
  });

  it('poniżej doby: <8h 0, 8–12h włącznie 22,50, >12h 45', () => {
    expect(d('2026-05-01T08:00', '2026-05-01T15:59')).toBe(0);
    expect(d('2026-05-01T08:00', '2026-05-01T16:00')).toBe(22.5);
    expect(d('2026-05-01T08:00', '2026-05-01T20:00')).toBe(22.5);
    expect(d('2026-05-01T08:00', '2026-05-01T20:01')).toBe(45);
    expect(d('2026-05-01T00:00', '2026-05-01T23:59')).toBe(45);
  });

  it('pełne doby po 45, reszta: 0 / ≤8h 22,50 / >8h 45', () => {
    expect(d('2026-05-01T08:00', '2026-05-02T08:00')).toBe(45);
    expect(d('2026-05-01T08:00', '2026-05-02T08:01')).toBe(67.5);
    expect(d('2026-05-01T08:00', '2026-05-02T16:00')).toBe(67.5);
    expect(d('2026-05-01T08:00', '2026-05-02T16:01')).toBe(90);
    expect(d('2026-05-01T08:00', '2026-05-04T10:00')).toBe(3 * 45 + 22.5);
  });

  it('nie przesuwa się na zmianie czasu (DST)', () => {
    expect(d('2026-03-28T12:00', '2026-03-29T12:00')).toBe(45);
    expect(d('2026-10-24T12:00', '2026-10-25T12:00')).toBe(45);
  });
});
