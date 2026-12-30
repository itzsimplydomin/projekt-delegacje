import { type ComponentPropsWithRef, type ReactNode } from 'react';

import { cx } from '@/shared/lib/cx';
import { Spinner } from '@/shared/ui/Spinner/Spinner';

import styles from './Button.module.css';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export interface ButtonProps extends ComponentPropsWithRef<'button'> {
  variant?: ButtonVariant;
  size?: 'md' | 'sm';
  /** Pokazuje spinner i blokuje ponowne kliknięcie (ochrona przed podwójnym wysłaniem). */
  loading?: boolean;
  /** Ikona (Lucide) przed tekstem; dekoracyjna, więc ukryta dla czytników. */
  icon?: ReactNode;
  fullWidth?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  fullWidth = false,
  disabled,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      disabled={(disabled ?? false) || loading}
      aria-busy={loading || undefined}
      className={cx(
        styles.button,
        styles[variant],
        styles[size],
        fullWidth && styles.fullWidth,
        className,
      )}
    >
      {loading ? (
        <Spinner size="sm" />
      ) : icon ? (
        <span aria-hidden="true" className={styles.icon}>
          {icon}
        </span>
      ) : null}
      {children}
    </button>
  );
}
