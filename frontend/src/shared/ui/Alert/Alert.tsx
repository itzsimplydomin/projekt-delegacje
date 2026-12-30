import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { type ReactNode } from 'react';

import { cx } from '@/shared/lib/cx';

import styles from './Alert.module.css';

export type AlertTone = 'info' | 'success' | 'warning' | 'error';

interface AlertProps {
  tone?: AlertTone;
  title?: string;
  children?: ReactNode;
  /** Akcja naprawcza (np. "Spróbuj ponownie"). */
  action?: ReactNode;
  className?: string;
}

const ICONS = { info: Info, success: CheckCircle2, warning: AlertTriangle, error: AlertCircle };
const TONE_LABEL: Record<AlertTone, string> = {
  info: 'Informacja',
  success: 'Sukces',
  warning: 'Ostrzeżenie',
  error: 'Błąd',
};

/** Znaczenie niesie ikona + tekst, nie sam kolor. Błędy są ogłaszane natychmiast (role="alert"). */
export function Alert({ tone = 'info', title, children, action, className }: AlertProps) {
  const Icon = ICONS[tone];
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cx(styles.alert, styles[tone], className)}
    >
      <Icon aria-hidden="true" className={styles.icon} size={20} />
      <div className={styles.body}>
        <p className={styles.title}>
          <span className="sr-only">{TONE_LABEL[tone]}: </span>
          {title ?? children}
        </p>
        {title && children ? <div className={styles.text}>{children}</div> : null}
        {action ? <div className={styles.action}>{action}</div> : null}
      </div>
    </div>
  );
}
