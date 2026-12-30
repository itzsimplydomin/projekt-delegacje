import { Eye, EyeOff } from 'lucide-react';
import { useState, type ComponentPropsWithRef } from 'react';

import { cx } from '@/shared/lib/cx';

import styles from './Field.module.css';
import { FieldShell } from './FieldShell';

interface CommonFieldProps {
  label: string;
  error?: string | undefined;
  hint?: string | undefined;
}

export interface InputProps
  extends
    Omit<ComponentPropsWithRef<'input'>, 'id' | 'aria-invalid' | 'aria-describedby'>,
    CommonFieldProps {}

export function Input({ label, error, hint, required, className, ...rest }: InputProps) {
  return (
    <FieldShell label={label} error={error} hint={hint} required={required}>
      {(a11y) => (
        <input {...rest} {...a11y} required={required} className={cx(styles.control, className)} />
      )}
    </FieldShell>
  );
}

/** Pole hasła z przełącznikiem widoczności; pozwala na wklejanie i menedżery haseł (WCAG 3.3.8). */
export function PasswordInput({
  label,
  error,
  hint,
  required,
  className,
  ...rest
}: Omit<InputProps, 'type'>) {
  const [visible, setVisible] = useState(false);
  return (
    <FieldShell label={label} error={error} hint={hint} required={required}>
      {(a11y) => (
        <div className={styles.passwordWrap}>
          <input
            {...rest}
            {...a11y}
            required={required}
            type={visible ? 'text' : 'password'}
            className={cx(styles.control, styles.withAction, className)}
          />
          <button
            type="button"
            className={styles.inlineAction}
            onClick={() => {
              setVisible((v) => !v);
            }}
            aria-pressed={visible}
            aria-label="Pokaż hasło"
          >
            {visible ? (
              <EyeOff aria-hidden="true" size={20} />
            ) : (
              <Eye aria-hidden="true" size={20} />
            )}
          </button>
        </div>
      )}
    </FieldShell>
  );
}

export interface TextareaProps
  extends
    Omit<ComponentPropsWithRef<'textarea'>, 'id' | 'aria-invalid' | 'aria-describedby'>,
    CommonFieldProps {}

export function Textarea({
  label,
  error,
  hint,
  required,
  className,
  rows = 4,
  ...rest
}: TextareaProps) {
  return (
    <FieldShell label={label} error={error} hint={hint} required={required}>
      {(a11y) => (
        <textarea
          {...rest}
          {...a11y}
          rows={rows}
          required={required}
          className={cx(styles.control, styles.textarea, className)}
        />
      )}
    </FieldShell>
  );
}
