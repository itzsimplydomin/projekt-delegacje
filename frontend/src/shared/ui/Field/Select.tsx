import { ChevronDown } from 'lucide-react';
import { type ComponentPropsWithRef } from 'react';

import { cx } from '@/shared/lib/cx';

import styles from './Field.module.css';
import { FieldShell } from './FieldShell';

export interface SelectProps extends Omit<
  ComponentPropsWithRef<'select'>,
  'id' | 'aria-invalid' | 'aria-describedby'
> {
  label: string;
  error?: string | undefined;
  hint?: string | undefined;
}

/** Natywny <select>: najlepsza obsługa klawiatury, czytników i dotyku (systemowy wybierak). */
export function Select({
  label,
  error,
  hint,
  required,
  className,
  children,
  ...rest
}: SelectProps) {
  return (
    <FieldShell label={label} error={error} hint={hint} required={required}>
      {(a11y) => (
        <div className={styles.selectWrap}>
          <select
            {...rest}
            {...a11y}
            required={required}
            className={cx(styles.control, styles.select, className)}
          >
            {children}
          </select>
          <ChevronDown aria-hidden="true" className={styles.chevron} size={20} />
        </div>
      )}
    </FieldShell>
  );
}
