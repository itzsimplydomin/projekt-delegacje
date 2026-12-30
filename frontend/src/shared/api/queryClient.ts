import { QueryClient } from '@tanstack/react-query';

import { isApiError } from './errors';

const MAX_QUERY_RETRIES = 2;

/**
 * Ponawiamy tylko zapytania odczytu zakończone błędem sieci lub 5xx.
 * 4xx (walidacja, 401, 403, 404) nie mają sensu przy ponowieniu. Mutacje nigdy nie są ponawiane.
 */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (failureCount >= MAX_QUERY_RETRIES) return false;
  return isApiError(error) && (error.kind === 'network' || error.kind === 'server');
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        retry: shouldRetryQuery,
        retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
        refetchOnWindowFocus: false,
      },
      mutations: { retry: false },
    },
  });
}
