# Delegacje — frontend

Aplikacja webowa do obsługi delegacji służbowych, współpracująca z backendem `DelegacjaAPI` (ASP.NET Core).
React 19 · TypeScript (strict) · Vite · CSS Modules · TanStack Query · React Router · React Hook Form · Zod · Lucide.

> Backend (`../DelegacjaAPI`) jest źródłem prawdy dla logiki biznesowej, kontraktów i uprawnień.
> Frontend nie zmienia backendu; uwagi do niego są w [docs/BACKEND.md](docs/BACKEND.md).

## Wymagania

- Node.js ≥ 20 (testowane na 24), npm ≥ 10

## Uruchomienie

```bash
cd frontend
npm install
cp .env.example .env.local        # opcjonalnie: nadpisz adres API
npm run dev                       # http://localhost:5173
```

Domyślnie (`.env.development`) aplikacja łączy się z `http://localhost:5111` (profil `http` backendu).
Backend wymaga własnej konfiguracji Azure (connection stringi, `Jwt:Key`) — patrz jego dokumentacja.

## Skrypty

| Skrypt                                        | Opis                                                              |
| --------------------------------------------- | ----------------------------------------------------------------- |
| `npm run dev`                                 | serwer deweloperski                                               |
| `npm run build`                               | typecheck + build produkcyjny (`dist/`, tryb `production`)        |
| `npm run build:staging`                       | build w trybie `staging` (wymaga `.env.staging`)                  |
| `npm run preview`                             | podgląd zbudowanej aplikacji                                      |
| `npm run typecheck` / `lint` / `format:check` | kontrola jakości                                                  |
| `npm test`                                    | testy jednostkowe i integracyjne (Vitest + React Testing Library) |
| `npm run test:e2e`                            | testy E2E (Playwright; mock API przez `page.route`, bez backendu) |
| `npm run check`                               | typecheck + lint + format + testy — uruchom przed commitem        |

Przed pierwszym `test:e2e`: `npx playwright install chromium`.

## Środowiska i konfiguracja

Konfiguracja pochodzi z plików `.env.<tryb>` (Vite). **Zmienne `VITE_*` trafiają do paczki JS i są publiczne — nie wolno w nich trzymać sekretów.**

| Zmienna             | Znaczenie                                  |
| ------------------- | ------------------------------------------ |
| `VITE_API_BASE_URL` | adres bazowy API bez końcowego `/`         |
| `VITE_APP_ENV`      | `development` \| `staging` \| `production` |

| Plik               | Tryb                    | Uwagi                                         |
| ------------------ | ----------------------- | --------------------------------------------- |
| `.env.development` | `npm run dev`           | `http://localhost:5111`                       |
| `.env.production`  | `npm run build`         | adres wdrożonego API                          |
| `.env.staging`     | `npm run build:staging` | **do utworzenia** — nie ma jeszcze środowiska |
| `.env.e2e`         | testy E2E               | adres, który przechwytuje mock                |
| `.env.local`       | lokalnie, poza git      | nadpisania                                    |

Konfiguracja jest walidowana Zodem przy starcie (`src/config/env.ts`) — błędny adres kończy się czytelnym komunikatem.

## Wdrożenie

`npm run build` tworzy statyczny katalog `dist/`. Konfiguracja pod **Azure Static Web Apps** jest w
`public/staticwebapp.config.json` (fallback SPA na `index.html`, nagłówki bezpieczeństwa, **CSP**).

Przed wdrożeniem:

1. W `staticwebapp.config.json` → `Content-Security-Policy` → `connect-src` musi zawierać adres API danego środowiska.
2. Po stronie backendu zawęź CORS (`AllowAnyOrigin`) do domeny frontendu.
3. Inny hosting (Azure Web App / nginx): serwuj `dist/`, przekieruj nieznane ścieżki na `index.html`
   i skopiuj nagłówki z pliku konfiguracyjnego.

## Dokumentacja

- [docs/ARCHITEKTURA.md](docs/ARCHITEKTURA.md) — struktura, warstwy, przepływ danych, stan
- [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) — tokeny, komponenty, dostępność, responsywność
- [docs/DECYZJE.md](docs/DECYZJE.md) — najważniejsze decyzje architektoniczne i ich uzasadnienie
- [docs/BACKEND.md](docs/BACKEND.md) — kontrakt API zastosowany we froncie i uwagi do backendu
