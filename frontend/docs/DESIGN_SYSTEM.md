# Design System

Kierunek wizualny: **Liquid Glass** (jak iOS 26): półprzezroczyste, rozmyte powierzchnie (`backdrop-filter`)
nad powoli dryfującym, granatowo-błękitnym tłem, kapsułowe przyciski, duże zaokrąglenia i sprężysty, płynny ruch.
Czytelność wciąż jest priorytetem: tekst leży na szkle o krytiu ≥ 62 %, a kontrast pilnują testy.
Czcionka: **Plus Jakarta Sans** (variable, hostowana lokalnie), ikony: **Lucide** (jedna grubość linii z tokena).
Paleta marki: granat `#0a1a3a / #142857 / #002e7a`, błękit `#6a9bd8`, tło `#f5f9ff`.

## Zasada nadrzędna

Surowe wartości (kolory, rozmiary, czasy) istnieją **wyłącznie** w `src/shared/styles/tokens.css`.
Komponenty (CSS Modules) używają tylko `var(--…)`. Pilnują tego automatyczne testy:

- `styleGuard.test.ts` — w żadnym `.css` poza tokenami: brak hex/rgb/hsl, `z-index` tylko z tokena,
  piksele tylko `1px`/`2px` (cienkie linie), breakpointy tylko z systemu (`min-width`, rem);
- `tokens.contrast.test.ts` — kontrast WCAG AA dla kluczowych par kolorów w **obu** motywach
  (tekst 4.5:1, granice kontrolek i fokus 3:1). Zmiana palety nie obniży dostępności niezauważenie.

## Warstwy tokenów

1. **Primitives** `--palette-*` — surowa paleta (granat/błękit marki, green, amber, red). Nie używać w komponentach.
2. **Semantic** `--color-*` — znaczenie (`--color-text`, `--color-surface`, `--color-primary`, `--color-danger`, …),
   różne dla motywu jasnego i ciemnego (`:root[data-theme='dark']`). Ciemny motyw to nie inwersja: powierzchnie
   jaśnieją wraz z elevation, akcenty są jaśniejsze i mniej nasycone, kontrast liczony osobno.
3. **Skale** — typografia, odstępy (siatka 4 px), promienie, cienie, z-index, animacje, rozmiary ikon i kontrolek.

| Grupa             | Tokeny                                                                                                                                                                                                                                                              |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kolory            | `--color-bg/surface/surface-raised/surface-sunken/surface-hover/surface-active`, `--color-text/-muted/-disabled`, `--color-border` (dekoracyjna) vs `--color-border-control` (granica kontrolki, ≥3:1), `--color-primary*`, `--color-danger*`, `--color-focus-ring` |
| Komunikaty        | `--color-{info,success,warning,error,neutral}-{bg,fg,border}` — zawsze z ikoną i tekstem                                                                                                                                                                            |
| Statusy biznesowe | `--color-status-{planned,ongoing,finished}-{bg,fg,border}`                                                                                                                                                                                                          |
| Typografia        | `--font-sans`, `--font-size-xs…2xl` (płynny `2xl`), `--font-weight-*`, `--line-height-*`                                                                                                                                                                            |
| Odstępy           | `--space-0…16` (4 px)                                                                                                                                                                                                                                               |
| Obramowania       | `--border-width-thin/thick`, `--focus-ring-width/offset`, `--radius-sm…full`                                                                                                                                                                                        |
| Ikony             | `--icon-size-sm/md/lg/xl`, `--icon-stroke-width`                                                                                                                                                                                                                    |
| Kontrolki         | `--control-height` (44 px), `--control-height-sm` (36 px; 44 px na `pointer: coarse`), `--control-min-target`                                                                                                                                                       |
| Warstwy           | `--z-base/sticky/nav/dropdown/overlay/modal/toast/tooltip`                                                                                                                                                                                                          |
| Ruch              | `--duration-fast/base/slow`, `--ease-standard/exit/out/spring`, `--stagger-step`, `--enter-distance` (zerowane przy `prefers-reduced-motion`)                                                                                                                       |
| Szkło             | `--glass-bg/-strong/-hover`, `--glass-control-bg`, `--glass-border`, `--glass-highlight`, `--glass-shadow*`, `--glass-filter*`, `--glass-divider`, `--glass-tint-*`; tło: `--ambient-*`                                                                             |
| Safe-area         | `--safe-top/right/bottom/left`                                                                                                                                                                                                                                      |
| Layout            | `--sidebar-width`, `--topbar-height`, `--bottom-nav-height`, `--content-max-width`, `--content-padding`, `--measure`                                                                                                                                                |

### Breakpointy (mobile first, tylko `min-width`)

`sm 40rem` · `md 48rem` · `lg 64rem` · `xl 80rem` · `2xl 100rem` (na ≥100rem skala interfejsu +12,5%).
Media query nie przyjmuje `var()`, więc wartości są kanoniczne i pilnowane testem. Odpowiednik w JS: `BREAKPOINTS` w `shared/lib/useMediaQuery.ts`.

## Liquid Glass — zasady

- **Powierzchnie `--color-surface*` pozostają nieprzezroczyste** (na nich liczony jest kontrast w teście). Szkło to osobna warstwa `--glass-*`;
  wartości półprzezroczyste (`rgb(… / x%)`) żyją tylko w `tokens.css`, a rozmycie jako `--glass-filter` (bez pikseli w komponentach).
- Wzór szkła w komponencie: `background: var(--glass-bg)`, `border: … var(--glass-border)`, `box-shadow: var(--glass-highlight), var(--glass-shadow)`,
  `backdrop-filter: var(--glass-filter)` (+ prefiks `-webkit-`). Szkło ma sens tylko nad barwnym tłem — dlatego `body::before/::after` w `global.css` rysują plamy `--ambient-*`.
- Tekst na szkle: krycie ≥ 62 %, a plamy tła nie mogą go obniżać poniżej 4.5:1. Obramowania kontrolek formularzy zostają wyraźne (`--color-border-control`, ≥3:1).
- Akcent tekstowy na jasnych powierzchniach to **ocean-deep** (`--color-link`) lub granat (`--color-accent-text`), nie `ocean-blue` (2.9:1 na bieli); ten jest dla wypełnień i ikon.

## Ruch

Wszystkie czasy i opóźnienia pochodzą z tokenów, więc `prefers-reduced-motion` (tokeny ≈ 0 ms, `--stagger-step: 0`) wyłącza je jednym ruchem.

- **Zmiana widoku** — `.page-enter` (fade) na wrapperze z `key={pathname}` w `AppShell`.
- **Listy** — globalna klasa `.stagger` na kontenerze: dzieci wjeżdżają kolejno (`@keyframes rise-in`, do 10 kroków). Bez `style` inline (CSP `style-src 'self'`).
  Użyta w kartach delegacji/użytkowników, `<tbody>`, ustawieniach i formularzu logowania.
- **Przyciski** — sprężyste „wciśnięcie” (`--ease-spring`), uniesienie tylko przy `(hover: hover)`. **Dialog** — wjazd z rozmyciem tła; **Toast** i **dolna nawigacja** — sprężyste wejście.
- **Tło** — dwie warstwy `--ambient-*` dryfują ~38 s (tylko `transform`). W testach e2e animacje nieskończone trzeba pomijać (`waitForEntryAnimations` w `e2e/helpers.ts`), bo axe mierzy kontrast na bieżących pikselach.

## Komponenty bazowe (`src/shared/ui`)

| Komponent                                      | Uwagi                                                                                                                                                                                                               |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Button`, `IconButton`                         | warianty primary/secondary/ghost/danger; `loading` blokuje przycisk (bez podwójnego wysłania); `IconButton` wymaga `label` (nazwa dostępna + `title`)                                                               |
| `Input`, `PasswordInput`, `Textarea`, `Select` | widoczna etykieta, `hint`, `error` powiązane przez `aria-describedby`/`aria-invalid`; ≥16 px (brak auto-zoomu iOS); `required` jako gwiazdka `aria-hidden` + atrybut; hasło z przełącznikiem, bez blokady wklejania |
| `Dialog`, `ConfirmDialog`                      | natywny `<dialog>.showModal()` (pułapka fokusu, `inert` tła, Escape); fokus wraca do wyzwalacza; na telefonie jako dolny arkusz; `dismissible=false` w trakcie zapisu                                               |
| `Table`                                        | przewijany region dostępny z klawiatury, `aria-sort`, sortowalne nagłówki jako przyciski                                                                                                                            |
| `Badge`                                        | ton + ikona + tekst; tony statusów biznesowych                                                                                                                                                                      |
| `Alert`                                        | ikona + tekst (nie sam kolor); `role="alert"` dla błędów, `role="status"` dla reszty                                                                                                                                |
| `Spinner`, `Skeleton`                          | skeleton dla list, spinner w przyciskach; wyłączone animacje przy reduced-motion (spinner zwalnia, bo jest wskaźnikiem postępu)                                                                                     |
| `Tooltip`                                      | zgodny z WCAG 1.4.13: hover + fokus, zostaje po najechaniu, zamykany Escape                                                                                                                                         |
| `Toast`                                        | region `aria-live="polite"`, nie kradnie fokusu; sukces znika po 5 s, błędy zostają do zamknięcia                                                                                                                   |
| `EmptyState`, `Pagination`                     | stany puste i stronicowanie                                                                                                                                                                                         |

## Stany interfejsu

Loading (skeleton + komunikat `role="status"`), empty, error (z akcją „Spróbuj ponownie”), success (toast),
disabled (obniżony kontrast + kursor + atrybut), hover, focus (`:focus-visible`, 3 px), active — zdefiniowane w komponentach bazowych.

## Responsywność

Nie tylko szerokość, ale **sposób interakcji i prezentacji**:

- nawigacja: dolny pasek (telefon/tablet) → panel boczny (≥1024 px); jedno źródło pozycji, dwa układy;
- dane: **karty** poniżej 768 px, **tabela** od 768 px (`useMediaQuery`);
- dialogi: dolny arkusz na telefonie, wyśrodkowany modal od 640 px; nagłówek i stopka zawsze widoczne, przewija się treść;
- cele dotykowe 44 px na ekranach dotykowych; `safe-area-inset-*` dla topbara, dolnej nawigacji i dialogów; `dvh` zamiast `vh`;
- ultrawide: treść ograniczona do `--content-max-width`, skala interfejsu zwiększona od 1600 px.

## Dostępność (WCAG 2.2 AA)

Semantyczny HTML, link „Przejdź do treści”, fokus przenoszony na treść po zmianie trasy, `scroll-padding` pod sticky nagłówek
(fokus nie jest zasłaniany), widoczny fokus, etykiety i błędy powiązane z polami, fokus na pierwszym błędnym polu po
nieudanym wysłaniu, kolejność wizualna = kolejność fokusu, `prefers-reduced-motion`, znaczenie nie tylko kolorem
(statusy: ikona + tekst; aktywna nawigacja: kolor + pogrubienie + wskaźnik; filtry: ramka + `aria-pressed`).
Automatyczny audyt axe (tagi `wcag2a/2aa/21aa/22aa`) w E2E obejmuje logowanie (także z błędami), listę, dialog,
panel admina i ustawienia w motywie jasnym i ciemnym.
