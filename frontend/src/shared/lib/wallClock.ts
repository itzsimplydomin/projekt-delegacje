/**
 * Konwencja dat: "czas ścienny" jako ciąg `YYYY-MM-DDTHH:mm` (taki sam jak wartość <input type="datetime-local">).
 *
 * Backend zapisuje DateTime z `DateTimeKind.Utc` bez żadnej konwersji, a PDF drukuje zapisaną wartość wprost.
 * Dlatego frontend NIGDY nie przelicza stref czasowych: wysyła to, co wpisał użytkownik, i wyświetla to,
 * co zwrócił serwer (ignorując sufiks "Z"). Dzięki temu godziny w UI i w PDF są identyczne.
 */

export type WallClock = string;

const WALL_CLOCK_PREFIX = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/;
const pad = (n: number): string => String(n).padStart(2, '0');

export function isWallClock(value: string): boolean {
  return WALL_CLOCK_PREFIX.test(value);
}

/** Z odpowiedzi API (`2026-12-21T08:00:00Z`) do `2026-12-21T08:00`. */
export function fromApiDateTime(raw: string): WallClock {
  const match = WALL_CLOCK_PREFIX.exec(raw);
  if (!match) throw new Error('Niepoprawny format daty');
  return raw.slice(0, 16);
}

/** Do żądania API: dodajemy sekundy, bez strefy (serwer traktuje jako zapisaną wartość). */
export function toApiDateTime(value: WallClock): string {
  return `${value}:00`;
}

export function nowWallClock(now: Date = new Date()): WallClock {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

/** `2026-12-21T08:00` → `21.12.2026 08:00` (formatowanie tekstowe, odporne na DST). */
export function formatDateTime(value: WallClock): string {
  const m = WALL_CLOCK_PREFIX.exec(value);
  if (!m) return value;
  return `${m[3]}.${m[2]}.${m[1]} ${m[4]}:${m[5]}`;
}

export function formatDate(value: WallClock): string {
  const m = WALL_CLOCK_PREFIX.exec(value);
  if (!m) return value;
  return `${m[3]}.${m[2]}.${m[1]}`;
}

export function getYearMonth(value: WallClock): { year: number; month: number } {
  const m = WALL_CLOCK_PREFIX.exec(value);
  if (!m) throw new Error('Niepoprawny format daty');
  return { year: Number(m[1]), month: Number(m[2]) };
}
