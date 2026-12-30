/** Wykonuje zadanie, gdy przeglądarka nic nie robi (Safari nie ma requestIdleCallback — wtedy krótki timeout). */
export function whenIdle(task: () => void): () => void {
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(task, { timeout: 4000 });
    return () => {
      window.cancelIdleCallback(id);
    };
  }
  const id = window.setTimeout(task, 1500);
  return () => {
    window.clearTimeout(id);
  };
}
