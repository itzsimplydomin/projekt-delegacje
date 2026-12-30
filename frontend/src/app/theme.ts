import { useState } from 'react';

export type Theme = 'light' | 'dark';
const STORAGE_KEY = 'delegacje.theme';

function current(): Theme {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

/** Motyw ustawia przed pierwszym renderem /theme-init.js (bez błysku); tu tylko go odczytujemy i zmieniamy. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(current);

  const apply = (next: Theme) => {
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // storage zablokowany — motyw działa do końca sesji karty
    }
    setTheme(next);
  };

  return {
    theme,
    setTheme: apply,
    toggle: () => {
      apply(theme === 'dark' ? 'light' : 'dark');
    },
  };
}
