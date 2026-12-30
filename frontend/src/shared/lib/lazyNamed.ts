import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- `lazy` wymaga ComponentType<any>; typy propsów zachowuje parametr T
type AnyComponent = ComponentType<any>;

type LazyNamed<T extends AnyComponent> = LazyExoticComponent<T> & {
  /** Pobiera chunk z wyprzedzeniem (np. w czasie bezczynności), żeby późniejsze otwarcie było natychmiastowe. */
  preload: () => void;
};

/**
 * `React.lazy` dla eksportów nazwanych (projekt nie używa eksportów domyślnych) + `preload()`.
 * Komponent trzeba renderować wewnątrz `<Suspense>`.
 */
export function lazyNamed<K extends string, T extends AnyComponent>(
  load: () => Promise<Record<K, T>>,
  name: K,
): LazyNamed<T> {
  const component = lazy<T>(async () => ({ default: (await load())[name] }));
  return Object.assign(component, {
    preload: () => {
      // Błąd sieci przy prefetchu nie jest problemem użytkownika — realny import zgłosi go przy otwarciu.
      load().catch(() => undefined);
    },
  });
}
