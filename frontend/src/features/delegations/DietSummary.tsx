import { Wallet } from 'lucide-react';

import { formatDiet, sumDiets } from './diet';
import styles from './DietSummary.module.css';
import { type Delegacja } from './schemas';
import { useCountUp } from './useCountUp';

interface DietSummaryProps {
  /** Wszystkie delegacje po filtrach (nie tylko bieżąca strona). */
  items: readonly Delegacja[];
  /** Opis zakresu, np. „w wybranym zakresie”. */
  scope: string;
}

function pluralizeDelegations(count: number): string {
  if (count === 1) return '1 delegacji';
  return `${count} delegacji`;
}

/** Kafelek z sumą diet dla aktualnie przefiltrowanych delegacji; liczba płynnie się zmienia wraz z filtrami. */
export function DietSummary({ items, scope }: DietSummaryProps) {
  const total = sumDiets(items);
  const animated = useCountUp(total);

  return (
    <section className={styles.tile} aria-labelledby="diet-summary-label">
      <span aria-hidden="true" className={styles.icon}>
        <Wallet />
      </span>
      <div className={styles.body}>
        <h2 id="diet-summary-label" className={styles.label}>
          Suma diet
        </h2>
        <p className={styles.value}>{formatDiet(animated)}</p>
        <p className={styles.meta}>
          {scope} · z {pluralizeDelegations(items.length)}
        </p>
      </div>
    </section>
  );
}
