import {
  createContext,
  use,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react';

import { sessionStore, type Session, type SessionEndReason } from './sessionStore';

interface AuthApi {
  session: Session | null;
  /** Powód ostatniego zakończenia sesji — pokazywany na ekranie logowania. */
  endReason: SessionEndReason | null;
  isAdmin: boolean;
  /** Rozpoczyna sesję z tokenu zwróconego przez backend. */
  signIn: (token: string) => boolean;
  signOut: () => void;
}

const AuthContext = createContext<AuthApi | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { session, endReason } = useSyncExternalStore(
    sessionStore.subscribe,
    sessionStore.getSnapshot,
  );
  const expiresAt = session?.expiresAt ?? null;

  // Efekt jest uzasadniony: synchronizujemy się z zegarem (system zewnętrzny). Backend nie ma refresh tokenu,
  // więc po wygaśnięciu (60 min) jedyną opcją jest ponowne logowanie.
  useEffect(() => {
    if (expiresAt === null) return;
    const timer = window.setTimeout(
      () => {
        sessionStore.end('expired');
      },
      Math.max(0, expiresAt - Date.now()),
    );
    return () => {
      window.clearTimeout(timer);
    };
  }, [expiresAt]);

  const value = useMemo<AuthApi>(
    () => ({
      session,
      endReason,
      isAdmin: session?.role === 'Admin',
      signIn: (token) => sessionStore.start(token),
      signOut: () => {
        sessionStore.end('logout');
      },
    }),
    [session, endReason],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthApi {
  const context = use(AuthContext);
  if (!context) throw new Error('useAuth wymaga AuthProvider');
  return context;
}

/** Sesja gwarantowana — tylko wewnątrz tras chronionych przez RequireAuth. */
export function useSession(): Session {
  const { session } = useAuth();
  if (!session) throw new Error('useSession użyty poza chronioną trasą');
  return session;
}
