import { sessionStore } from '@/features/auth';
import { configureHttp } from '@/shared/api/http';

import { queryClient } from './queryClient';

/**
 * Jedyne miejsce, które łączy warstwę HTTP (shared) z sesją (features/auth).
 * Zależności płyną w dół: app → features → shared, a shared nie zna sesji.
 */
export function wireApp(): void {
  configureHttp({
    getToken: sessionStore.getToken,
    onUnauthorized: () => {
      // wiele równoległych 401 kończy sesję tylko raz
      if (sessionStore.getSnapshot().session) sessionStore.end('expired');
    },
  });

  // Dane poprzedniego użytkownika nie mogą być widoczne po zalogowaniu kolejnego.
  sessionStore.subscribe(() => {
    if (!sessionStore.getSnapshot().session) queryClient.clear();
  });
}
