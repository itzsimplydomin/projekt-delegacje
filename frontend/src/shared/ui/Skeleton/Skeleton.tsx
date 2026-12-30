import { cx } from '@/shared/lib/cx';

import styles from './Skeleton.module.css';

interface SkeletonProps {
  className?: string;
  /** Wysokość w jednostkach tokenów odstępów, np. "var(--space-4)". */
  height?: string;
}

/** Dekoracyjny szkielet — treść ładowaną ogłasza rodzic przez aria-busy / komunikat statusu. */
export function Skeleton({ className, height }: SkeletonProps) {
  return (
    <span
      className={cx(styles.skeleton, className)}
      aria-hidden="true"
      style={height ? { height } : undefined}
    />
  );
}
