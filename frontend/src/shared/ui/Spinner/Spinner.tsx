import { cx } from '@/shared/lib/cx';

import styles from './Spinner.module.css';

interface SpinnerProps {
  /** Tekst dla czytników ekranu; pomiń, gdy spinner jest dekoracją przy widocznym tekście. */
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function Spinner({ label, size = 'md', className }: SpinnerProps) {
  return (
    <span
      className={cx(styles.spinner, styles[size], className)}
      role={label ? 'status' : undefined}
      aria-hidden={label ? undefined : true}
    >
      {label ? <span className="sr-only">{label}</span> : null}
    </span>
  );
}
