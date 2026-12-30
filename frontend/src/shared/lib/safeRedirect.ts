/**
 * Zapobiega open redirect: akceptujemy wyłącznie ścieżki względne w obrębie aplikacji.
 * Odrzucamy `//host`, `/\host`, schematy (`javascript:`, `https:`) i ścieżkę logowania (pętla).
 */
export function safeRedirectPath(candidate: string | null | undefined, fallback = '/'): string {
  if (!candidate) return fallback;
  if (!candidate.startsWith('/') || candidate.startsWith('//') || candidate.startsWith('/\\'))
    return fallback;
  for (let i = 0; i < candidate.length; i++) {
    if (candidate.charCodeAt(i) < 32) return fallback; // znaki sterujące (np. CR/LF)
  }
  if (candidate === '/login' || candidate.startsWith('/login?')) return fallback;
  return candidate;
}
