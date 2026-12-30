import { type WallClock } from '@/shared/lib/wallClock';

import { type Delegacja } from './schemas';

/**
 * Dieta za delegację — wiernie odwzorowuje `CalculateDelegationValue` z backendowych PDF-ów
 * (`DelegacjaPdf` i `DelegacjeMonthlyPdf`, które liczą identycznie). Przy zmianie reguł zmieniaj obie strony.
 *
 * Reguły (czas trwania = koniec − początek, liczony jako czas ścienny, bez stref/DST — jak w PDF):
 *  - koniec ≤ początek → 0
 *  - poniżej doby: < 8 h → 0; 8–12 h (włącznie) → 22,50; > 12 h → 45,00
 *  - doba i więcej: każda pełna doba → 45,00, reszta: 0 → 0; ≤ 8 h → 22,50; > 8 h → 45,00
 */
const FULL_RATE = 45;
const HALF_RATE = 22.5;
const MINUTES_PER_DAY = 24 * 60;

const WALL_CLOCK = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/;

/** Minuty od epoki dla czasu ściennego; UTC tylko po to, by wyeliminować przesunięcia DST. */
function toMinutes(value: WallClock): number {
  const m = WALL_CLOCK.exec(value);
  if (!m) return Number.NaN;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5])) / 60000;
}

export function calculateDiet(start: WallClock, end: WallClock): number {
  const totalMinutes = toMinutes(end) - toMinutes(start);
  if (!(totalMinutes > 0)) return 0;

  const fullDays = Math.floor(totalMinutes / MINUTES_PER_DAY);
  const restMinutes = totalMinutes % MINUTES_PER_DAY;

  if (fullDays === 0) {
    if (totalMinutes < 8 * 60) return 0;
    if (totalMinutes <= 12 * 60) return HALF_RATE;
    return FULL_RATE;
  }

  let total = fullDays * FULL_RATE;
  if (restMinutes > 0) total += restMinutes <= 8 * 60 ? HALF_RATE : FULL_RATE;
  return total;
}

export function getDiet(
  delegation: Pick<Delegacja, 'dataRozpoczecia' | 'dataZakonczenia'>,
): number {
  return calculateDiet(delegation.dataRozpoczecia, delegation.dataZakonczenia);
}

const currency = new Intl.NumberFormat('pl-PL', {
  style: 'currency',
  currency: 'PLN',
  minimumFractionDigits: 2,
});

export function formatDiet(amount: number): string {
  return currency.format(amount);
}

/** Suma diet dla zbioru delegacji (np. po zastosowaniu filtrów). Stawki są wielokrotnościami 22,50, więc suma jest dokładna. */
export function sumDiets(
  delegations: readonly Pick<Delegacja, 'dataRozpoczecia' | 'dataZakonczenia'>[],
): number {
  return delegations.reduce((total, delegation) => total + getDiet(delegation), 0);
}
