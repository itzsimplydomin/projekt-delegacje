import { describe, expect, it } from 'vitest';

import {
  formatDate,
  formatDateTime,
  fromApiDateTime,
  getYearMonth,
  nowWallClock,
  toApiDateTime,
} from './wallClock';

describe('wallClock', () => {
  it('ignoruje sufiks Z z serwera — bez przesunięcia strefy', () => {
    expect(fromApiDateTime('2026-12-21T08:00:00Z')).toBe('2026-12-21T08:00');
    expect(fromApiDateTime('2026-12-21T08:00:00.0000000Z')).toBe('2026-12-21T08:00');
  });

  it('wysyła czas bez strefy', () => {
    expect(toApiDateTime('2026-12-21T08:00')).toBe('2026-12-21T08:00:00');
  });

  it('round-trip nie zmienia godziny', () => {
    const typed = '2026-03-29T02:30'; // nieistniejąca godzina w Europie/Warszawie (DST)
    expect(fromApiDateTime(`${toApiDateTime(typed)}Z`)).toBe(typed);
  });

  it('formatuje po polsku', () => {
    expect(formatDateTime('2026-12-21T08:05')).toBe('21.12.2026 08:05');
    expect(formatDate('2026-12-21T08:05')).toBe('21.12.2026');
  });

  it('nowWallClock używa składników lokalnych', () => {
    expect(nowWallClock(new Date(2026, 0, 5, 9, 7))).toBe('2026-01-05T09:07');
  });

  it('wyciąga rok i miesiąc', () => {
    expect(getYearMonth('2026-02-28T23:59')).toEqual({ year: 2026, month: 2 });
  });

  it('odrzuca śmieci', () => {
    expect(() => fromApiDateTime('jutro')).toThrow();
  });
});
