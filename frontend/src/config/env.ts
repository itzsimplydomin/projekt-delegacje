import { z } from 'zod';

const envSchema = z.object({
  VITE_API_BASE_URL: z
    .url({ protocol: /^https?$/, error: 'VITE_API_BASE_URL musi być adresem http(s)' })
    .transform((url) => url.replace(/\/+$/, '')),
  VITE_APP_ENV: z.enum(['development', 'staging', 'production']),
});

const parsed = envSchema.safeParse(import.meta.env);

if (!parsed.success) {
  // Konfiguracja jest sprawdzana przy starcie, żeby błąd był jasny, a nie ukryty w losowym żądaniu.
  throw new Error(`Niepoprawna konfiguracja środowiska: ${z.prettifyError(parsed.error)}`);
}

export const env = {
  apiBaseUrl: parsed.data.VITE_API_BASE_URL,
  appEnv: parsed.data.VITE_APP_ENV,
  isProduction: parsed.data.VITE_APP_ENV === 'production',
} as const;
