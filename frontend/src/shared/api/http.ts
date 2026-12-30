import { type z } from 'zod';

import { env } from '@/config/env';

import { ApiError, parseErrorResponse } from './errors';

export interface HttpAuthBridge {
  getToken: () => string | null;
  /** Wywoływane przy 401 na żądaniu wymagającym sesji (nie przy logowaniu). */
  onUnauthorized: () => void;
}

let bridge: HttpAuthBridge = { getToken: () => null, onUnauthorized: () => undefined };

/** Warstwa `app` wpina tu sesję — shared nie zna features/auth (zależności tylko w dół). */
export function configureHttp(next: HttpAuthBridge): void {
  bridge = next;
}

const REQUEST_TIMEOUT_MS = 30_000;

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | undefined>;
  signal?: AbortSignal | undefined;
  /** Żądania logowania: 401 oznacza błędne dane, a nie wygasłą sesję. */
  anonymous?: boolean;
}

function buildUrl(path: string, query: RequestOptions['query']): string {
  const url = new URL(`${env.apiBaseUrl}${path}`);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }
  return url.toString();
}

async function send(path: string, options: RequestOptions): Promise<Response> {
  const headers = new Headers({ Accept: 'application/json, application/pdf' });
  const token = options.anonymous ? null : bridge.getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const init: RequestInit = {
    method: options.method ?? 'GET',
    headers,
    signal: AbortSignal.any([
      AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      ...(options.signal ? [options.signal] : []),
    ]),
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  };
  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json');
    init.body = JSON.stringify(options.body);
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, options.query), init);
  } catch (error) {
    // Anulowanie przez wywołującego (TanStack Query) musi przejść dalej bez zmian.
    if (options.signal?.aborted) throw error;
    throw new ApiError('network');
  }

  if (!response.ok) {
    const apiError = await parseErrorResponse(response);
    if (apiError.kind === 'unauthorized' && !options.anonymous) bridge.onUnauthorized();
    throw apiError;
  }
  return response;
}

/** JSON + walidacja odpowiedzi schematem Zod (granica zaufania). */
export async function requestJson<S extends z.ZodType>(
  path: string,
  schema: S,
  options: RequestOptions = {},
): Promise<z.output<S>> {
  const response = await send(path, options);
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError('contract', { status: response.status });
  }
  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    console.error('Odpowiedź API niezgodna ze schematem', path, parsed.error.issues.length);
    throw new ApiError('contract', { status: response.status });
  }
  return parsed.data;
}

/** Pobranie pliku (PDF) z nagłówkiem autoryzacji. */
export async function requestBlob(path: string, options: RequestOptions = {}): Promise<Blob> {
  const response = await send(path, options);
  return response.blob();
}
