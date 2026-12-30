import { useSearchParams } from 'react-router';

import { nowWallClock } from '@/shared/lib/wallClock';

import { parseFilters, serializeFilters, type Filters } from './query';

/** Stan filtrów żyje w URL (URL state): można go udostępnić, działa „wstecz” i odświeżenie strony. */
export function useDelegationFilters() {
  const [params, setParams] = useSearchParams();
  const now = nowWallClock();
  const filters = parseFilters(params, now);

  const update = (patch: Partial<Filters>) => {
    // zmiana filtra wraca na pierwszą stronę, chyba że zmieniamy samą stronę
    const next: Filters = { ...filters, strona: 1, ...patch };
    setParams(serializeFilters(next, now), { replace: true });
  };

  const reset = () => {
    setParams(new URLSearchParams(), { replace: true });
  };

  return { filters, update, reset, now };
}
