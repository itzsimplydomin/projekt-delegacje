import { z } from 'zod';

export type Role = 'Admin' | 'User';

/**
 * Dekodowanie JWT WYŁĄCZNIE do wyświetlania (email, rola, wygaśnięcie). Nie weryfikujemy podpisu —
 * tego i tak nie da się zrobić bezpiecznie we frontendzie; autoryzacja jest po stronie backendu.
 *
 * Backend buduje token przez `new JwtSecurityToken(claims…)`, więc klucze claimów mogą być pełnymi URI
 * (`…/identity/claims/name`) albo krótkimi (`unique_name`, `role`) — obsługujemy oba warianty.
 */
const NAME_KEYS = [
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name',
  'unique_name',
  'name',
  'email',
  'sub',
] as const;
const ROLE_KEYS = [
  'http://schemas.microsoft.com/ws/2008/06/identity/claims/role',
  'role',
  'roles',
] as const;

const payloadSchema = z.looseObject({ exp: z.number().optional() });

export interface TokenClaims {
  email: string;
  role: Role;
  /** Unix ms; null, jeśli token nie ma `exp`. */
  expiresAt: number | null;
}

function base64UrlDecode(segment: string): string {
  const padded = segment
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(Math.ceil(segment.length / 4) * 4, '=');
  const binary = atob(padded);
  return new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
}

function firstString(payload: Record<string, unknown>, keys: readonly string[]): string | null {
  for (const key of keys) {
    const value = payload[key];
    const candidate: unknown = Array.isArray(value) ? (value as unknown[])[0] : value;
    if (typeof candidate === 'string' && candidate.length > 0) return candidate;
  }
  return null;
}

/** Zwraca null dla tokenu, którego nie da się odczytać (np. uszkodzony wpis w sessionStorage). */
export function decodeToken(token: string): TokenClaims | null {
  try {
    const segment = token.split('.')[1];
    if (!segment) return null;
    const payload = payloadSchema.parse(JSON.parse(base64UrlDecode(segment)) as unknown);
    const email = firstString(payload, NAME_KEYS);
    if (!email) return null;

    // Najmniejsze uprawnienia: wszystko poza dokładnym "Admin" traktujemy jak zwykłego użytkownika.
    const role: Role = firstString(payload, ROLE_KEYS) === 'Admin' ? 'Admin' : 'User';
    return { email, role, expiresAt: payload.exp === undefined ? null : payload.exp * 1000 };
  } catch {
    return null;
  }
}
