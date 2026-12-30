import { type ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';

import { useAuth } from './AuthProvider';
import { type Role } from './jwt';

/** Trasa dostępna tylko po zalogowaniu; zapamiętuje, dokąd wrócić po zalogowaniu. */
export function RequireAuth() {
  const { session, endReason } = useAuth();
  const location = useLocation();
  if (!session) {
    // Po świadomym wylogowaniu nie zapamiętujemy strony, do której miałby wrócić następny użytkownik.
    if (endReason === 'logout') return <Navigate to="/login" replace />;
    const returnTo = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?returnTo=${encodeURIComponent(returnTo)}`} replace />;
  }
  return <Outlet />;
}

interface RequireRoleProps {
  requiredRole: Role;
  /** Widok 403 renderowany zamiast treści. */
  forbidden: ReactNode;
}

/** Tylko warstwa prezentacji — prawdziwa autoryzacja jest po stronie backendu ([Authorize(Roles = "Admin")]). */
export function RequireRole({ requiredRole, forbidden }: RequireRoleProps) {
  const { session } = useAuth();
  return session?.role === requiredRole ? <Outlet /> : forbidden;
}
