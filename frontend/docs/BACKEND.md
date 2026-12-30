# Backend `DelegacjaAPI` — kontrakt użyty we froncie i uwagi

Źródło: analiza kodu `../DelegacjaAPI` (kontrolery, DTO, serwisy). **Nie zmieniano backendu.**

> ⚠️ **Czego nie zweryfikowano na działającym backendzie:** backend wymaga Azure Storage i `Jwt:Key`, więc
> lokalnie go nie uruchomiono. Poniższe ustalenia pochodzą z lektury kodu, a testy E2E używają stanowego
> mocka zgodnego z tym kodem. Do sprawdzenia przy pierwszym połączeniu z prawdziwym API: (a) wielkość liter
> pól JSON (zakładamy camelCase — domyślne dla ASP.NET), (b) klucze claimów w tokenie (obsługujemy pełne URI
> i krótkie `unique_name`/`role`), (c) że CORS przepuszcza adres frontendu.

## Endpointy użyte we froncie

| Endpoint                                               | Rola             | Uwagi                                                                    |
| ------------------------------------------------------ | ---------------- | ------------------------------------------------------------------------ |
| `POST /api/auth/login`                                 | anonim           | `{ email, password }` → `{ token }`; błąd: 401 + tekst                   |
| `POST /api/auth/change-password`                       | zalogowany       | `{ currentPassword, newPassword, confirmNewPassword }`                   |
| `GET /api/delegacje`                                   | zalogowany       | Admin: wszystkie; User: własne. Bez paginacji/filtrów                    |
| `POST /api/delegacje`                                  | zalogowany       | Admin może podać `userEmail`; walidacja `start ≤ koniec`                 |
| `PUT /api/delegacje/{id}`                              | właściciel/Admin | pola opcjonalne; **brak walidacji zakresu dat**                          |
| `DELETE /api/delegacje/{id}`                           | właściciel/Admin | `Forbid()` → pusty 403                                                   |
| `POST /api/delegacje/{id}/pdf`                         | właściciel/Admin | PDF jako blob                                                            |
| `POST /api/delegacje/monthly-pdf?year&month&userEmail` | zalogowany       | filtr po miesiącu **daty zakończenia**; 404 `"Brak delegacji"` gdy pusto |
| `GET /api/admin/users`                                 | Admin            | lista użytkowników                                                       |
| `POST /api/admin/register`                             | Admin            | `{ imie, nazwisko, email, password, rola: Admin\|User }`                 |
| `POST /api/admin/users/{email}/reset-password`         | Admin            | `{ newPassword }`, pełna polityka haseł                                  |
| `DELETE /api/admin/users/{email}`                      | Admin            | usuwa też delegacje użytkownika                                          |

Sesja: JWT w nagłówku `Authorization: Bearer`, ważność 60 min, **brak refresh tokenu i brak `/me`** (email i rola z dekodowania tokenu;
zwykły użytkownik nie ma endpointu zwracającego własne imię i nazwisko, więc UI pokazuje email).

Funkcje, których backend **nie ma** (więc nie ma ich we froncie): edycja danych użytkownika, zmiana roli,
statusy/akceptacja delegacji, paginacja/filtrowanie/sortowanie po stronie serwera, wyliczanie diet w API.

## Kształty błędów

1. zwykły tekst (`BadRequest("…")`, `Unauthorized("…")`) — krótkie komunikaty biznesowe pokazujemy użytkownikowi;
2. `ValidationProblemDetails` (`{ errors: { "Miejsce": ["…"] } }`) — mapowane na pola formularza bez rozróżniania wielkości liter
   (obsługa kluczy typu `Miejsce`, `$.dataRozpoczecia`);
3. pusta odpowiedź (`Forbid()` → 403).

## Uwagi do backendu (nie naprawiano — wymagają Twojej decyzji)

| #   | Waga       | Problem                                                                                                                                                                                                     | Gdzie                                     |
| --- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| 1   | **wysoka** | `GET /api/delegacje/{id}` nie sprawdza właściciela — każdy zalogowany odczyta cudzą delegację znając ID (IDOR). Zwraca też surowy model (`rowKey`, bez `id`)                                                | `DelegacjeController.GetById`             |
| 2   | **wysoka** | `register` przy wyjątku zwraca `BadRequest(ex.ToString())` — stack trace trafia do klienta (front go nie wyświetla, ale wyciek jest na poziomie API)                                                        | `AdminController.Register`                |
| 3   | średnia    | W komentarzu w `Uzytkownik.cs` są hasła domyślne kont (admin i użytkownicy) — usunąć z repozytorium i upewnić się, że nie działają na produkcji                                                             | `Models/Uzytkownik.cs`                    |
| 4   | średnia    | CORS `AllowAnyOrigin` — zawęzić do domeny frontendu                                                                                                                                                         | `Program.cs`                              |
| 5   | średnia    | Swagger UI serwowany pod `/` także na produkcji                                                                                                                                                             | `Program.cs`                              |
| 6   | średnia    | `UpdateDelegation` nie waliduje `start ≤ koniec` (Create waliduje)                                                                                                                                          | `DelegacjeController.Update`              |
| 7   | niska      | Usuwanie użytkownika i `users/{email}/delegacje` porównują email zapisany małymi literami z `UserEmail` w oryginalnej wielkości — dla adresów z wielkimi literami delegacje mogą się nie znaleźć/nie usunąć | `AdminController`, `TableStorageServices` |
| 8   | niska      | Trzy różne reguły haseł (rejestracja: brak, zmiana: ≥6, reset: pełna)                                                                                                                                       | kontrolery                                |
| 9   | niska      | Brak `[ProducesResponseType]` — `swagger.json` bez schematów odpowiedzi (uniemożliwia generowanie klienta)                                                                                                  | kontrolery                                |
| 10  | niska      | Dwie niespójne implementacje wyliczania diet (`TableStorageServices` vs `DelegacjaPdf`)                                                                                                                     | serwisy/PDF                               |
| 11  | niska      | `GetAll` pobiera całą tabelę i filtruje w pamięci (także dla zwykłego użytkownika) — nie skaluje się                                                                                                        | `TableStorageServices`                    |
| 12  | niska      | Brak CORS `Access-Control-Expose-Headers: Content-Disposition` — front buduje nazwy plików sam                                                                                                              | `Program.cs`                              |
