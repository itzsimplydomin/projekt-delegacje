import { describe, expect, it } from 'vitest';

import {
  applyFilters,
  currentMonthRange,
  defaultFilters,
  hasActiveFilters,
  normalizeText,
  paginate,
  parseFilters,
  serializeFilters,
  sortDelegations,
  type Filters,
} from './query';
import { type Delegacja } from './schemas';

const make = (over: Partial<Delegacja> & Pick<Delegacja, 'id'>): Delegacja => ({
  userEmail: 'jan@firma.pl',
  pracownikImie: 'Jan',
  pracownikNazwisko: 'Kowalski',
  miejsce: 'Gdańsk',
  dataRozpoczecia: '2026-12-01T08:00',
  dataZakonczenia: '2026-12-03T18:00',
  uwagi: '',
  ...over,
});

const NOW = '2026-12-21T12:00';
const DEFAULTS = defaultFilters(NOW);
/** Filtry bez zakresu dat (domyślnie byłby bieżący miesiąc), żeby testować pojedyncze reguły. */
const f = (over: Partial<Filters>): Filters => ({ ...DEFAULTS, od: '', do: '', ...over });

const list: Delegacja[] = [
  make({
    id: '1',
    miejsce: 'Łódź',
    dataRozpoczecia: '2026-12-20T08:00',
    dataZakonczenia: '2026-12-22T18:00',
  }), // w trakcie
  make({
    id: '2',
    miejsce: 'Kraków',
    dataRozpoczecia: '2027-01-10T08:00',
    dataZakonczenia: '2027-01-11T18:00',
    userEmail: 'ala@firma.pl',
    pracownikImie: 'Ala',
    pracownikNazwisko: 'Nowak',
  }), // planowana
  make({ id: '3', miejsce: 'Gdańsk', uwagi: 'Targi morskie' }), // zakończona
];

describe('normalizeText', () => {
  it('ignoruje wielkość liter i polskie znaki', () => {
    expect(normalizeText('Łódź ŻÓŁĆ')).toBe('lodz zolc');
  });
});

describe('applyFilters', () => {
  it('szuka bez polskich znaków w miejscu, pracowniku i uwagach', () => {
    expect(applyFilters(list, f({ q: 'lodz' })).map((d) => d.id)).toEqual(['1']);
    expect(applyFilters(list, f({ q: 'nowak' })).map((d) => d.id)).toEqual(['2']);
    expect(applyFilters(list, f({ q: 'TARGI' })).map((d) => d.id)).toEqual(['3']);
  });

  it('filtruje po pracowniku (email bez rozróżniania wielkości liter)', () => {
    expect(applyFilters(list, f({ pracownik: 'ALA@firma.pl' })).map((d) => d.id)).toEqual(['2']);
  });

  it('zakres dat obejmuje delegacje nachodzące na przedział', () => {
    expect(applyFilters(list, f({ od: '2026-12-22', do: '2026-12-25' })).map((d) => d.id)).toEqual([
      '1',
    ]);
    expect(applyFilters(list, f({ od: '2026-12-23' })).map((d) => d.id)).toEqual(['2']);
  });
});

describe('sortDelegations', () => {
  it('sortuje po polsku (Łódź po Kraków, przed Szczecinem)', () => {
    const cities = ['Szczecin', 'Łódź', 'Kraków', 'Gdańsk'].map((m, i) =>
      make({ id: String(i), miejsce: m }),
    );
    expect(sortDelegations(cities, 'miejsce', 'asc').map((d) => d.miejsce)).toEqual([
      'Gdańsk',
      'Kraków',
      'Łódź',
      'Szczecin',
    ]);
  });

  it('nie mutuje wejścia i respektuje kierunek', () => {
    const copy = [...list];
    const desc = sortDelegations(list, 'dataRozpoczecia', 'desc').map((d) => d.id);
    expect(list).toEqual(copy);
    expect(desc).toEqual(['2', '1', '3']);
    expect(sortDelegations(list, 'dataRozpoczecia', 'asc').map((d) => d.id)).toEqual([
      '3',
      '1',
      '2',
    ]);
  });
});

describe('paginate', () => {
  const items = Array.from({ length: 45 }, (_, i) => i);
  it('dzieli na strony i ogranicza numer strony do zakresu', () => {
    expect(paginate(items, 1, 20)).toMatchObject({ page: 1, pageCount: 3, total: 45 });
    expect(paginate(items, 3, 20).items).toHaveLength(5);
    expect(paginate(items, 99, 20).page).toBe(3);
    expect(paginate(items, -4, 20).page).toBe(1);
  });
  it('pusta lista ma jedną stronę', () => {
    expect(paginate([], 1)).toMatchObject({ page: 1, pageCount: 1, items: [] });
  });
});

describe('domyślny miesiąc', () => {
  it('wylicza pierwszy i ostatni dzień miesiąca (także luty i rok przestępny)', () => {
    expect(currentMonthRange('2026-12-21T12:00')).toEqual({ od: '2026-12-01', do: '2026-12-31' });
    expect(currentMonthRange('2026-02-10T08:00')).toEqual({ od: '2026-02-01', do: '2026-02-28' });
    expect(currentMonthRange('2028-02-10T08:00')).toEqual({ od: '2028-02-01', do: '2028-02-29' });
  });

  it('domyślne filtry obejmują bieżący miesiąc, a lista pokazuje tylko jego delegacje', () => {
    expect(DEFAULTS).toMatchObject({ od: '2026-12-01', do: '2026-12-31' });
    // 1 i 3 zachodzą na grudzień; 2 (styczeń 2027) nie
    expect(applyFilters(list, DEFAULTS).map((d) => d.id)).toEqual(['1', '3']);
  });
});

describe('URL state', () => {
  it('round-trip zachowuje filtry, a domyślne nie trafiają do adresu', () => {
    const filters = f({ q: 'gdańsk', sort: 'miejsce', dir: 'asc', strona: 3 });
    const params = serializeFilters(filters, NOW);
    expect(params.get('od')).toBe(''); // pusty zakres to świadomy wybór, nie domyślny miesiąc
    expect(parseFilters(params, NOW)).toEqual(filters);
    expect(serializeFilters(DEFAULTS, NOW).toString()).toBe('');
  });

  it('brak parametrów daje bieżący miesiąc, a `od=&do=` wszystkie delegacje', () => {
    expect(parseFilters(new URLSearchParams(), NOW)).toEqual(DEFAULTS);
    expect(parseFilters(new URLSearchParams('od=&do='), NOW)).toMatchObject({ od: '', do: '' });
  });

  it('ignoruje niepoprawne wartości z URL', () => {
    const parsed = parseFilters(
      new URLSearchParams('sort=__proto__&dir=up&strona=-2&od=jutro&q=' + 'a'.repeat(500)),
      NOW,
    );
    expect(parsed).toMatchObject({
      sort: 'dataRozpoczecia',
      dir: 'desc',
      strona: 1,
      od: '2026-12-01',
    });
    expect(parsed.q).toHaveLength(100);
  });
});

describe('hasActiveFilters', () => {
  it('domyślny miesiąc nie jest aktywnym filtrem; zmiana zakresu, fraza i pracownik są', () => {
    expect(hasActiveFilters(DEFAULTS, NOW)).toBe(false);
    expect(hasActiveFilters({ ...DEFAULTS, sort: 'miejsce', strona: 2 }, NOW)).toBe(false);
    expect(hasActiveFilters({ ...DEFAULTS, od: '', do: '' }, NOW)).toBe(true);
    expect(hasActiveFilters({ ...DEFAULTS, q: 'x' }, NOW)).toBe(true);
    expect(hasActiveFilters({ ...DEFAULTS, pracownik: 'a@b.pl' }, NOW)).toBe(true);
  });
});
