/**
 * Backend zwraca błędy w trzech kształtach:
 *  1. zwykły tekst (`BadRequest("...")`),
 *  2. ValidationProblemDetails z [ApiController] (`{ errors: { "Miejsce": ["..."] } }`),
 *  3. pusta odpowiedź (np. 403 z `Forbid()`).
 * Dodatkowo `register` przy wyjątku zwraca `ex.ToString()` (stack trace) — tego nigdy nie pokazujemy.
 */

export type ApiErrorKind =
  | 'network' // brak połączenia / timeout / CORS
  | 'unauthorized' // 401
  | 'forbidden' // 403
  | 'not-found' // 404
  | 'validation' // 400/422
  | 'conflict' // 409
  | 'server' // 5xx
  | 'contract'; // odpowiedź niezgodna z oczekiwanym schematem

export type FieldErrors = Readonly<Record<string, string>>;

const DEFAULT_MESSAGES: Record<ApiErrorKind, string> = {
  network: 'Brak połączenia z serwerem. Sprawdź internet i spróbuj ponownie.',
  unauthorized: 'Sesja wygasła lub dane logowania są nieprawidłowe.',
  forbidden: 'Nie masz uprawnień do wykonania tej operacji.',
  'not-found': 'Nie znaleziono żądanego zasobu.',
  validation: 'Dane są nieprawidłowe. Sprawdź formularz i spróbuj ponownie.',
  conflict: 'Operacja koliduje z aktualnym stanem danych.',
  server: 'Wystąpił błąd serwera. Spróbuj ponownie za chwilę.',
  contract: 'Serwer zwrócił nieoczekiwane dane. Spróbuj ponownie za chwilę.',
};

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | null;
  /** Komunikat bezpieczny do pokazania użytkownikowi. */
  readonly userMessage: string;
  readonly fieldErrors: FieldErrors;

  constructor(
    kind: ApiErrorKind,
    options: { status?: number; userMessage?: string; fieldErrors?: FieldErrors } = {},
  ) {
    super(options.userMessage ?? DEFAULT_MESSAGES[kind]);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = options.status ?? null;
    this.userMessage = options.userMessage ?? DEFAULT_MESSAGES[kind];
    this.fieldErrors = options.fieldErrors ?? {};
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

/** Bezpieczny komunikat dla dowolnego błędu (nieznane błędy dostają komunikat ogólny). */
export function getUserMessage(error: unknown): string {
  return isApiError(error) ? error.userMessage : DEFAULT_MESSAGES.server;
}

const MAX_SAFE_TEXT_LENGTH = 200;

/** Krótki, jednolinijkowy tekst bez śladów wyjątku .NET — inaczej nie ufamy treści. */
export function sanitizeServerText(text: string): string | null {
  const trimmed = text.trim().replace(/^"|"$/g, '');
  if (trimmed.length === 0 || trimmed.length > MAX_SAFE_TEXT_LENGTH) return null;
  if (/[\r\n]/.test(trimmed)) return null;
  if (/exception|\bat\s+\S+\.\S+\(|stack\s?trace/i.test(trimmed)) return null;
  if (/^[<{[]/.test(trimmed)) return null; // HTML/JSON, nie komunikat dla człowieka
  return trimmed;
}

/** `$.dataRozpoczecia`, `Miejsce`, `request.Miejsce` → `dataRozpoczecia`, `miejsce`, `miejsce` */
export function normalizeFieldKey(key: string): string {
  const last =
    key
      .replace(/^\$\.?/, '')
      .split('.')
      .pop() ?? key;
  const withoutIndex = last.replace(/\[\d+\]$/, '');
  return withoutIndex.charAt(0).toLowerCase() + withoutIndex.slice(1);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseValidationBody(body: unknown): { fieldErrors: FieldErrors; title: string | null } {
  if (!isRecord(body)) return { fieldErrors: {}, title: null };

  const fieldErrors: Record<string, string> = {};
  if (isRecord(body.errors)) {
    for (const [key, value] of Object.entries(body.errors)) {
      const first = Array.isArray(value) ? value.find((v) => typeof v === 'string') : value;
      if (typeof first === 'string') {
        const safe = sanitizeServerText(first);
        if (safe) fieldErrors[normalizeFieldKey(key)] = safe;
      }
    }
  }
  const title = typeof body.title === 'string' ? sanitizeServerText(body.title) : null;
  return { fieldErrors, title };
}

function kindForStatus(status: number): ApiErrorKind {
  if (status === 401) return 'unauthorized';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'not-found';
  if (status === 409) return 'conflict';
  if (status >= 500) return 'server';
  return 'validation';
}

/** Buduje ApiError z odpowiedzi HTTP (body czytane najwyżej raz). */
export async function parseErrorResponse(response: Response): Promise<ApiError> {
  const kind = kindForStatus(response.status);
  const contentType = response.headers.get('content-type') ?? '';

  let rawText = '';
  try {
    rawText = await response.text();
  } catch {
    // ciało nieczytelne — zostaje komunikat domyślny
  }

  if (contentType.includes('json') && rawText) {
    try {
      const { fieldErrors, title } = parseValidationBody(JSON.parse(rawText) as unknown);
      const first = Object.values(fieldErrors)[0];
      return new ApiError(kind, {
        status: response.status,
        fieldErrors,
        ...(kind === 'validation' && (first ?? title)
          ? { userMessage: first ?? title ?? DEFAULT_MESSAGES.validation }
          : {}),
      });
    } catch {
      return new ApiError(kind, { status: response.status });
    }
  }

  // 4xx z tekstem to komunikaty biznesowe backendu ("Użytkownik już istnieje"); 5xx nigdy nie cytujemy.
  const text = kind === 'validation' || kind === 'not-found' ? sanitizeServerText(rawText) : null;
  return new ApiError(kind, { status: response.status, ...(text ? { userMessage: text } : {}) });
}
