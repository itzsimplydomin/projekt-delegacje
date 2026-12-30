import { decodeToken, type Role } from './jwt';

export interface Session {
  token: string;
  email: string;
  role: Role;
  expiresAt: number | null;
}

export type SessionEndReason = 'expired' | 'logout';

interface Snapshot {
  session: Session | null;
  endReason: SessionEndReason | null;
}

/**
 * Token żyje w pamięci modułu; kopia w sessionStorage tylko po to, by odświeżenie karty nie wylogowywało.
 * sessionStorage znika po zamknięciu karty (w odróżnieniu od localStorage). Kompromis: skrypt wstrzyknięty
 * przez XSS mógłby token odczytać — dlatego CSP, brak dangerouslySetInnerHTML i minimum zależności.
 * Cookie httpOnly wymagałoby zmiany backendu (poza zakresem).
 */
const STORAGE_KEY = 'delegacje.token';

function sessionFromToken(token: string, now = Date.now()): Session | null {
  const claims = decodeToken(token);
  if (!claims) return null;
  if (claims.expiresAt !== null && claims.expiresAt <= now) return null;
  return { token, ...claims };
}

function readStorage(): string | null {
  try {
    return sessionStorage.getItem(STORAGE_KEY);
  } catch {
    return null; // tryb prywatny / zablokowany storage
  }
}

function writeStorage(token: string | null): void {
  try {
    if (token) sessionStorage.setItem(STORAGE_KEY, token);
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // brak persystencji nie jest błędem krytycznym
  }
}

function restore(): Snapshot {
  const stored = readStorage();
  const session = stored ? sessionFromToken(stored) : null;
  if (stored && !session) writeStorage(null);
  return { session, endReason: stored && !session ? 'expired' : null };
}

let snapshot: Snapshot = restore();
const listeners = new Set<() => void>();

function publish(next: Snapshot): void {
  snapshot = next;
  listeners.forEach((listener) => {
    listener();
  });
}

export const sessionStore = {
  getSnapshot: (): Snapshot => snapshot,
  getToken: (): string | null => snapshot.session?.token ?? null,
  subscribe: (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  /** Zwraca false, jeśli token jest nieczytelny lub już wygasły — wtedy sesji nie zakładamy. */
  start: (token: string): boolean => {
    const session = sessionFromToken(token);
    if (!session) return false;
    writeStorage(token);
    publish({ session, endReason: null });
    return true;
  },
  end: (reason: SessionEndReason): void => {
    writeStorage(null);
    publish({ session: null, endReason: reason });
  },
  /** Do testów. */
  reset: (): void => {
    writeStorage(null);
    publish({ session: null, endReason: null });
  },
};
