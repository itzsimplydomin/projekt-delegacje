import { type WallClock } from '@/shared/lib/wallClock';

import { type Delegacja } from './schemas';

/**
 * Backend (GET /api/delegacje) zwraca WSZYSTKIE rekordy bez paginacji, filtrowania i sortowania —
 * dlatego robimy to po stronie klienta. Stan trzymamy w URL (można go udostępnić i działa przycisk „wstecz”).
 */
export const PAGE_SIZE = 20;

export const SORT_FIELDS = ['dataRozpoczecia', 'dataZakonczenia', 'miejsce', 'pracownik'] as const;
export type SortField = (typeof SORT_FIELDS)[number];
export type SortDir = 'asc' | 'desc';

export interface Filters {
  q: string;
  /** email pracownika (filtr dla administratora) lub '' */
  pracownik: string;
  /** YYYY-MM-DD lub '' (domyślnie: pierwszy dzień bieżącego miesiąca) */
  od: string;
  do: string;
  sort: SortField;
  dir: SortDir;
  strona: number;
}

const pad = (n: number): string => String(n).padStart(2, '0');

/** Pierwszy i ostatni dzień miesiąca, w którym jest `now` (YYYY-MM-DD). */
export function currentMonthRange(now: WallClock): { od: string; do: string } {
  const year = Number(now.slice(0, 4));
  const month = Number(now.slice(5, 7));
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const prefix = `${String(year).padStart(4, '0')}-${pad(month)}`;
  return { od: `${prefix}-01`, do: `${prefix}-${pad(lastDay)}` };
}

/** Domyślnie lista pokazuje delegacje z bieżącego miesiąca (zakres dat można wyczyścić, by zobaczyć wszystkie). */
export function defaultFilters(now: WallClock): Filters {
  const month = currentMonthRange(now);
  return {
    q: '',
    pracownik: '',
    od: month.od,
    do: month.do,
    sort: 'dataRozpoczecia',
    dir: 'desc',
    strona: 1,
  };
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** Odporne parsowanie: niepoprawne wartości z URL są ignorowane (wracamy do domyślnych). */
export function parseFilters(params: URLSearchParams, now: WallClock): Filters {
  const defaults = defaultFilters(now);
  const sort = params.get('sort');
  const dir = params.get('dir');
  const strona = Number(params.get('strona'));
  // Brak parametru = domyślny miesiąc; pusty parametr (`od=`) = użytkownik świadomie wyczyścił zakres.
  const od = params.get('od') ?? defaults.od;
  const to = params.get('do') ?? defaults.do;

  return {
    q: (params.get('q') ?? '').slice(0, 100),
    pracownik: (params.get('pracownik') ?? '').slice(0, 200),
    od: od === '' || DATE_ONLY.test(od) ? od : defaults.od,
    do: to === '' || DATE_ONLY.test(to) ? to : defaults.do,
    sort:
      sort && (SORT_FIELDS as readonly string[]).includes(sort)
        ? (sort as SortField)
        : defaults.sort,
    dir: dir === 'asc' || dir === 'desc' ? dir : defaults.dir,
    strona: Number.isInteger(strona) && strona > 1 ? strona : 1,
  };
}

/** Zapisuje tylko wartości różne od domyślnych — krótkie, czytelne adresy. */
export function serializeFilters(filters: Filters, now: WallClock): URLSearchParams {
  const defaults = defaultFilters(now);
  const params = new URLSearchParams();
  for (const key of Object.keys(defaults) as (keyof Filters)[]) {
    // także pusta data (przy niepustej domyślnej) trafia do adresu — inaczej wróciłby domyślny miesiąc
    if (filters[key] !== defaults[key]) params.set(key, String(filters[key]));
  }
  return params;
}

/** Małe litery bez ogonków (także „ł”, którego NFD nie rozkłada) — wyszukiwanie „lodz” znajdzie „Łódź”. */
export function normalizeText(value: string): string {
  return value
    .toLocaleLowerCase('pl')
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '');
}

const fullName = (d: Delegacja) => `${d.pracownikImie} ${d.pracownikNazwisko}`.trim();

export function applyFilters(list: readonly Delegacja[], filters: Filters): Delegacja[] {
  const query = normalizeText(filters.q.trim());
  const from = filters.od ? `${filters.od}T00:00` : null;
  const to = filters.do ? `${filters.do}T23:59` : null;

  return list.filter((d) => {
    if (filters.pracownik && d.userEmail.toLowerCase() !== filters.pracownik.toLowerCase())
      return false;
    // zakres dat: delegacja pasuje, jeśli jej przedział nachodzi na wybrany
    if (from && d.dataZakonczenia < from) return false;
    if (to && d.dataRozpoczecia > to) return false;
    if (query) {
      const haystack = normalizeText(`${d.miejsce} ${fullName(d)} ${d.userEmail} ${d.uwagi}`);
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

const collator = new Intl.Collator('pl', { sensitivity: 'base', numeric: true });

export function sortDelegations(
  list: readonly Delegacja[],
  sort: SortField,
  dir: SortDir,
): Delegacja[] {
  const sign = dir === 'asc' ? 1 : -1;
  const compare = (a: Delegacja, b: Delegacja): number => {
    switch (sort) {
      case 'miejsce':
        return collator.compare(a.miejsce, b.miejsce);
      case 'pracownik':
        return collator.compare(
          `${a.pracownikNazwisko} ${a.pracownikImie}`,
          `${b.pracownikNazwisko} ${b.pracownikImie}`,
        );
      default:
        return a[sort].localeCompare(b[sort]);
    }
  };
  // Stabilny wynik: przy remisie wcześniejsza data rozpoczęcia, potem id.
  return [...list].sort(
    (a, b) =>
      sign * compare(a, b) ||
      b.dataRozpoczecia.localeCompare(a.dataRozpoczecia) ||
      a.id.localeCompare(b.id),
  );
}

export interface Page<T> {
  items: T[];
  page: number;
  pageCount: number;
  total: number;
}

export function paginate<T>(list: readonly T[], page: number, size = PAGE_SIZE): Page<T> {
  const pageCount = Math.max(1, Math.ceil(list.length / size));
  const current = Math.min(Math.max(1, page), pageCount);
  return {
    items: list.slice((current - 1) * size, current * size),
    page: current,
    pageCount,
    total: list.length,
  };
}

/** Czy filtry różnią się od domyślnych (pod „Wyczyść filtry”). Sortowanie i strona nie liczą się jako filtr. */
export function hasActiveFilters(filters: Filters, now: WallClock): boolean {
  const defaults = defaultFilters(now);
  return (
    Boolean(filters.q || filters.pracownik) ||
    filters.od !== defaults.od ||
    filters.do !== defaults.do
  );
}
