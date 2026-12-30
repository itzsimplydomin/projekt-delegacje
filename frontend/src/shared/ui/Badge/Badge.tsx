import { type ReactNode } from 'react';

import { cx } from '@/shared/lib/cx';

import styles from './Badge.module.css';

export type BadgeTone =
  'neutral' | 'info' | 'success' | 'warning' | 'error' | 'planned' | 'ongoing' | 'finished';

interface BadgeProps {
  tone?: BadgeTone;
  /** Ikona wzmacnia znaczenie, ale tekst zawsze jest obecny (kolor to nie jedyny nośnik informacji). */
  icon?: ReactNode;
  children: ReactNode;
}

export function Badge({ tone = 'neutral', icon, children }: BadgeProps) {
  return (
    <span className={cx(styles.badge, styles[tone])}>
      {icon ? (
        <span aria-hidden="true" className={styles.icon}>
          {icon}
        </span>
      ) : null}
      {children}
    </span>
  );
}
