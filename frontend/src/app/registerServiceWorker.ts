// eslint-disable-next-line import-x/no-unresolved -- moduł wirtualny generowany przez vite-plugin-pwa
import { registerSW } from 'virtual:pwa-register';

const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;
const DEFER_WHILE_DIALOG_MS = 5000;

/**
 * Service worker z automatyczną aktualizacją.
 *
 * Nowa wersja pobiera się w tle (po wdrożeniu — przy starcie, po powrocie do karty i co godzinę).
 * Aktywujemy ją i przeładowujemy stronę automatycznie, ale NIE w trakcie otwartego okna dialogowego,
 * żeby nie zgubić niezapisanego formularza — wtedy czekamy, aż użytkownik je zamknie.
 */
export function registerServiceWorker(): void {
  // Tylko produkcja; tryb e2e działa bez SW, bo cache zakłócałby mocki sieci w Playwright.
  if (!import.meta.env.PROD || import.meta.env.MODE === 'e2e') return;

  const updateServiceWorker = registerSW({
    immediate: true,
    onNeedRefresh() {
      const apply = () => {
        if (document.querySelector('dialog[open]')) {
          window.setTimeout(apply, DEFER_WHILE_DIALOG_MS);
          return;
        }
        void updateServiceWorker(true);
      };
      apply();
    },
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      const checkForUpdate = () => {
        if (navigator.onLine) void registration.update();
      };
      window.setInterval(checkForUpdate, UPDATE_CHECK_INTERVAL_MS);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') checkForUpdate();
      });
    },
  });
}
