import { useEffect, useRef, useState } from 'react';

const DURATION_MS = 450;

const easeOut = (t: number) => 1 - (1 - t) ** 3;

/**
 * Płynnie „dolicza” wyświetlaną liczbę od poprzedniej do nowej wartości (np. po zmianie filtrów).
 * Przy prefers-reduced-motion i przy pierwszym renderze pokazuje wartość od razu.
 */
export function useCountUp(target: number): number {
  const [shown, setShown] = useState(target);
  const current = useRef(target);

  useEffect(() => {
    const from = current.current;
    if (from === target) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      current.current = target;
      const id = requestAnimationFrame(() => {
        setShown(target);
      });
      return () => {
        cancelAnimationFrame(id);
      };
    }

    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min((now - start) / DURATION_MS, 1);
      const value = from + (target - from) * easeOut(progress);
      current.current = value;
      setShown(value);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [target]);

  return shown;
}
