# Architektura

## Struktura (feature-based)

```
src/
  app/            składanie aplikacji: providery, router, powłoka (layout), ErrorBoundary, wiring
  pages/          cienkie kompozycje tras (lazy-loadowane); mogą łączyć wiele funkcjonalności
  features/
    auth/         logowanie, sesja (JWT), guardy tras, zmiana hasła
    delegations/  lista, filtry, formularz, PDF, status wyprowadzony z dat
    admin/        użytkownicy: lista, rejestracja, reset hasła, usuwanie
  shared/
    api/          klient HTTP, model błędów, QueryClient
    ui/           komponenty bazowe (Button, Field, Dialog, Table, …)
    lib/          dziedzinowo-neutralne narzędzia (daty, formularze, redirect, polityka haseł)
    styles/       tokens.css (Design System), global.css
  config/         walidowana konfiguracja środowiska
  test/           setup i helpery testów
e2e/              testy Playwright + stanowy mock API
```

## Reguły zależności (egzekwowane przez ESLint)

```
app → pages → features → shared
```

- Zależności tylko „w dół”: `shared` nie importuje z `features`, `features` nie importuje z `pages`/`app`
  (`import-x/no-restricted-paths`).
- **Funkcjonalności nie importują się nawzajem** — łączy je dopiero `pages/` lub `app/`.
  Przykład: lista pracowników (`admin`) zasila filtry i formularze delegacji (`delegations`),
  ale robi to `pages/DelegationsPage` przez prop `people`, a nie import w `delegations`.
- Import do funkcjonalności tylko przez jej publiczne API (`@/features/<nazwa>` → `index.ts`).
- Brak cykli (`import-x/no-cycle`), brak `export default`.

Odwrócenie zależności: warstwa HTTP (`shared`) nie zna sesji. `app/wiring.ts` wpina
`sessionStore.getToken` i obsługę 401 przez `configureHttp(...)`.

## Rodzaje stanu

| Rodzaj       | Narzędzie                         | Przykłady                                                      |
| ------------ | --------------------------------- | -------------------------------------------------------------- |
| Server state | TanStack Query                    | lista delegacji, użytkownicy; invalidacja po mutacjach         |
| URL state    | React Router (`useSearchParams`)  | filtry, sortowanie, strona listy (`?q=&status=&sort=&strona=`) |
| Form state   | React Hook Form + Zod             | formularze logowania, delegacji, użytkowników                  |
| Client state | `useState` lokalnie               | otwarte okna dialogowe, rozwinięte sekcje                      |
| Sesja        | `sessionStore` (moduł) + kontekst | token w pamięci, email/rola z JWT                              |

Brak globalnego store’a — nie ma danych, które wymagałyby go ponad powyższe.

## Komunikacja z API

`shared/api/http.ts`:

- jedno miejsce konfiguracji adresu (`env.apiBaseUrl`), nagłówek `Authorization: Bearer`, `credentials: 'omit'`;
- timeout 30 s łączony z `AbortSignal` z TanStack Query (anulowanie nieaktualnych zapytań);
- odpowiedź JSON jest **walidowana schematem Zod** (granica zaufania); niezgodność → `ApiError('contract')`;
- 401 na żądaniu uwierzytelnionym → koniec sesji; 401 przy logowaniu (`anonymous: true`) to błędne dane;
- ponawianie (`queryClient.ts`): tylko zapytania odczytu, tylko błędy sieci/5xx, maks. 2×; mutacje nigdy;
- ochrona przed podwójnym wysłaniem: przyciski w stanie `loading` są `disabled`.

`shared/api/errors.ts` — model błędów (`ApiError`) obsługujący trzy kształty błędów backendu
(tekst, `ValidationProblemDetails`, pusty 403) oraz **nigdy nie ujawniający stack trace**
(`sanitizeServerText` odrzuca wieloliniowe/długie treści i ślady wyjątków .NET).

## Daty — „czas ścienny”

Backend zapisuje `DateTime` z `Kind=Utc` **bez konwersji**, a PDF drukuje zapisaną wartość wprost.
Dlatego frontend nigdy nie przelicza stref: wysyła `YYYY-MM-DDTHH:mm:00` (bez `Z`) i wyświetla to, co
zwróci serwer (ignorując sufiks `Z`). Dzięki temu godziny w UI i w PDF są identyczne. Domenowo daty to
ciągi `YYYY-MM-DDTHH:mm` (`shared/lib/wallClock.ts`), czyli dokładnie wartość `<input type="datetime-local">`.

## Paginacja, filtrowanie, sortowanie

Backend ich nie obsługuje (`GET /api/delegacje` zwraca wszystko), więc dzieją się po stronie klienta
(`features/delegations/query.ts` — czyste funkcje, w pełni testowane). Stan jest w URL. Gdy backend
dostanie stronicowanie, zmiana ogranicza się do tego pliku i `api.ts`.

## Bezpieczeństwo — podsumowanie

| Zagadnienie      | Rozwiązanie                                                                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| XSS              | React escapuje treść; brak `dangerouslySetInnerHTML`; CSP bez `unsafe-inline`/`unsafe-eval`; skrypt motywu jako zewnętrzny plik                  |
| CSRF             | nie dotyczy — uwierzytelnianie nagłówkiem Bearer, żądania z `credentials: 'omit'`                                                                |
| Token            | w pamięci + `sessionStorage` (znika z kartą). Kompromis: skrypt wstrzyknięty przez XSS mógłby go odczytać. `httpOnly` wymagałoby zmiany backendu |
| Sesja            | wygasa po 60 min (brak refresh tokenu w backendzie); timer + obsługa 401; po końcu sesji czyszczony cache zapytań                                |
| Kontrola dostępu | `RequireAuth`/`RequireRole` tylko dla prezentacji; autoryzacja jest po stronie backendu                                                          |
| Przekierowania   | `returnTo` akceptuje wyłącznie ścieżki względne (`safeRedirectPath`)                                                                             |
| Sekrety          | brak w kodzie; `VITE_*` są publiczne                                                                                                             |
| Logi             | brak tokenów i haseł w logach                                                                                                                    |
| Zależności       | `npm audit` w `npm run check` jest zalecany w CI (obecnie 0 podatności)                                                                          |

Token JWT jest dekodowany **tylko do wyświetlania** (email, rola, `exp`); podpisu nie weryfikujemy.

## Obsługa błędów

`ErrorBoundary` (poza routerem) + `RouteErrorPage` (błędy tras/ładowania modułów) + strony 403/404/500,
baner offline (`OfflineBanner`), komunikat o wygaśnięciu sesji na ekranie logowania. Użytkownik nie widzi
stack trace ani szczegółów technicznych; te trafiają tylko do `console.error`.

## Wydajność

Lazy loading widoków (`lazy` w trasach), wydzielone chunki bibliotek (`vite.config.ts`: react, router, dane/formularze),
fonty Plus Jakarta Sans (variable) hostowane lokalnie (`@fontsource-variable`, podzbiory `latin` i `latin-ext` przez `unicode-range`),
brak memoizacji „na zapas”. Orientacyjny rozmiar (gzip): ~160 kB łącznie, z czego kod aplikacji ~13 kB.
