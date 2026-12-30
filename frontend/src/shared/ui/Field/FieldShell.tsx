import { useId, type ReactNode } from 'react';

import styles from './Field.module.css';

export interface ControlA11yProps {
  id: string;
  'aria-invalid': true | undefined;
  'aria-describedby': string | undefined;
}

export interface FieldShellProps {
  label: string;
  error?: string | undefined;
  hint?: string | undefined;
  required?: boolean | undefined;
  /** Przekazuje kontrolce id oraz atrybuty ARIA powiązane z etykietą, podpowiedzią i błędem. */
  children: (control: ControlA11yProps) => ReactNode;
}

/** Wspólna powłoka pól: widoczna etykieta, podpowiedź i błąd pod polem (nie sam placeholder). */
export function FieldShell({ label, error, hint, required, children }: FieldShellProps) {
  const baseId = useId();
  const hintId = hint ? `${baseId}-hint` : undefined;
  const errorId = error ? `${baseId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={styles.field}>
      <label htmlFor={baseId} className={styles.label}>
        {label}
        {required ? (
          <span className={styles.required} aria-hidden="true">
            {' '}
            *
          </span>
        ) : null}
      </label>
      {children({
        id: baseId,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': describedBy,
      })}
      {hint ? (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className={styles.error}>
          <span className="sr-only">Błąd: </span>
          {error}
        </p>
      ) : null}
    </div>
  );
}
