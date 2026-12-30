import { type ComponentPropsWithRef, type ReactNode } from 'react';

import { cx } from '@/shared/lib/cx';

import { type ButtonVariant } from './Button';
import styles from './Button.module.css';

interface IconButtonProps extends Omit<ComponentPropsWithRef<'button'>, 'children' | 'aria-label'> {
  /** Obowiązkowa nazwa dostępna (przycisk bez widocznego tekstu). */
  label: string;
  icon: ReactNode;
  variant?: ButtonVariant;
  size?: 'md' | 'sm';
}

export function IconButton({
  label,
  icon,
  variant = 'ghost',
  size = 'md',
  className,
  type = 'button',
  ...rest
}: IconButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      aria-label={label}
      title={label}
      className={cx(styles.button, styles[variant], styles[size], styles.iconOnly, className)}
    >
      <span aria-hidden="true" className={styles.icon}>
        {icon}
      </span>
    </button>
  );
}
