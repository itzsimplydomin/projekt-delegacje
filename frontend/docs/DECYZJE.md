# Decyzje architektoniczne (ADR)

Format: kontekst → decyzja → konsekwencje.

## 1. Feature-based z jednokierunkowymi warstwami

**Kontekst.** Trzy obszary (auth, delegacje, admin) o wyraźnych granicach. **Decyzja.** `app → pages → features → shared`,
funkcjonalności nie znają się nawzajem, import tylko przez `index.ts`; egzekwowane lintem. **Konsekwencje.** Funkcjonalności
łączy `pages/` (np. lista pracowników do formularza delegacji przez prop). Odrobinę więcej „klejenia”, ale zero cykli.

## 2. Ręcznie pisane typy + Zod na granicy API (bez generatora z OpenAPI)

**Kontekst.** Swagger jest dostępny, lecz akcje zwracają `IActionResult` bez `[ProducesResponseType]` — `swagger.json`
nie ma schematów odpowiedzi. **Decyzja.** Schematy Zod per endpoint; typy wyprowadzone ze schematów (`z.output`).
**Konsekwencje.** Kontrakt jest sprawdzany w runtime (niezgodność → kontrolowany błąd). Gdy backend doda adnotacje, można
rozważyć generator.

## 3. Token w pamięci + `sessionStorage`

**Kontekst.** Backend zwraca JWT w body, nie ustawia cookie, nie ma refresh tokenu ani `/me`. **Decyzja.** Token w module
(pamięć) z kopią w `sessionStorage`; rola i email z dekodowania JWT (tylko prezentacja). **Konsekwencje.** Odświeżenie karty
nie wylogowuje, zamknięcie karty tak. Ryzyko XSS jest ograniczane CSP i brakiem wstrzykiwania HTML, ale nie zerowe;
pełna ochrona wymagałaby cookie `httpOnly` (zmiana backendu). CSRF nie dotyczy (Bearer, `credentials: 'omit'`).

## 4. Filtrowanie/sortowanie/stronicowanie po stronie klienta, stan w URL

**Kontekst.** `GET /api/delegacje` zwraca wszystko. **Decyzja.** Czyste funkcje w `query.ts`, stan w query string.
**Konsekwencje.** Działa dla setek–tysięcy rekordów; przy większej skali potrzebne stronicowanie po stronie serwera.

## 5. Daty jako „czas ścienny” bez konwersji stref

**Kontekst.** Backend ustawia `Kind=Utc` bez konwersji, PDF drukuje zapisaną wartość. **Decyzja.** Brak przeliczeń stref;
format `YYYY-MM-DDTHH:mm`. **Konsekwencje.** UI i PDF pokazują te same godziny. Wada: jeśli kiedyś backend zacznie
traktować wartości jako UTC, trzeba zmienić `wallClock.ts` w jednym miejscu.

## 6. Edycja i filtr „po pracowniku” z danych listy

**Kontekst.** `GET /api/delegacje/{id}` zwraca surowy model bez `id` i **bez kontroli właściciela**;
`GET /api/admin/users/{email}/delegacje` porównuje email małymi literami z zapisanym oryginałem.
**Decyzja.** Nie używamy tych endpointów; dane z `GET /api/delegacje` (admin dostaje wszystko). **Konsekwencje.** Jedno źródło prawdy, brak obejścia błędów backendu.

## 7. Domyślnie bieżący miesiąc, bez statusów

**Decyzja.** Lista domyślnie pokazuje delegacje z bieżącego miesiąca (filtr „Od dnia/Do dnia” ustawiony na jego pierwszy
i ostatni dzień, `defaultFilters` w `query.ts`). Status (planowana/w trakcie/zakończona) został usunięty z filtrów i widoków.
**Konsekwencje.** Brak parametrów `od`/`do` w URL = bieżący miesiąc; `od=&do=` (puste) = wszystkie delegacje — dlatego
wyczyszczone daty są zapisywane w adresie. „Wyczyść filtry” wraca do bieżącego miesiąca.

## 8. Dieta w tabeli liczona we froncie wg algorytmu z PDF

Backend nie zwraca kwot — istnieją tylko w kodzie PDF-ów (`DelegacjaPdf` i `DelegacjeMonthlyPdf`, identyczny algorytm
dobowy). Frontend odwzorowuje go w `features/delegations/diet.ts` (testy w `diet.test.ts`), żeby kolumna „Dieta”
zgadzała się z wydrukiem. `TableStorageServices.CalculateDelegationValue` (liczy dzień po dniu) jest martwym kodem,
który daje inne wyniki — nie jest używany. Zmiana reguł w PDF wymaga zmiany `diet.ts`.

## 9. Polityka haseł: pełna w formularzach

Backend ma trzy różne reguły (rejestracja: brak, zmiana: ≥6 znaków, reset: pełna). Formularze stosują pełną politykę
(≥8, wielka i mała litera, cyfra, znak specjalny) wszędzie — bezpieczniej, a backend przyjmie to w każdym przypadku.

## 10. Natywny `<dialog>` i `<select>`

Mniej kodu i lepsza dostępność niż własne implementacje (pułapka fokusu, inert, Escape, systemowy wybierak na dotyku).

## 11. Własne komponenty zamiast biblioteki UI

Wymóg briefu (CSS Modules, bez Tailwind i bibliotek komponentów). Zestaw jest mały i dopasowany do potrzeb;
jakość pilnują testy kontrastu, style guard i audyt axe.

## 12. Testy: Vitest + RTL, E2E z `page.route` (bez MSW)

Mock API dla Playwright jest stanowy i zgodny z kontraktem (kody, kształty błędów, reguły uprawnień). MSW nie wnosi tu
nic ponad to, a dodaje zależność. E2E uruchamia build z `.env.e2e`, więc testuje to, co trafi na produkcję.

## Zależności (uzasadnienie)

| Pakiet                                                                                                                 | Po co                                                      |
| ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `react`, `react-dom`                                                                                                   | UI                                                         |
| `react-router`                                                                                                         | routing, lazy routes, guardy                               |
| `@tanstack/react-query`                                                                                                | stan serwerowy, cache, anulowanie, retry                   |
| `react-hook-form`, `zod`, `@hookform/resolvers`                                                                        | formularze i walidacja; resolver to oficjalny most RHF↔Zod |
| `lucide-react`                                                                                                         | ikony (wymóg)                                              |
| `@fontsource-variable/plus-jakarta-sans`                                                                               | fonty hostowane lokalnie (prywatność, CSP, brak CDN)       |
| dev: `vite`, `typescript`, `eslint` + pluginy (`typescript-eslint`, `import-x`, `jsx-a11y`, `react-hooks`), `prettier` | jakość                                                     |
| dev: `vitest`, `@testing-library/*`, `jsdom`                                                                           | testy                                                      |
| dev: `@playwright/test`, `@axe-core/playwright`                                                                        | E2E i automatyczny audyt a11y                              |

Świadomie **bez**: biblioteki dat (wystarczy tekst + `Intl`), `jwt-decode` (kilka linii, tylko prezentacja),
globalnego store’a, biblioteki animacji.
