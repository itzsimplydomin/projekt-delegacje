import { type ReactNode } from 'react';

import styles from './StatusPage.module.css';

interface StatusPageProps {
  code: string;
  title: string;
  description: string;
  icon: ReactNode;
  actions?: ReactNode;
}

/** Wspólny układ dla widoków 403 / 404 / 500 — komunikat dla człowieka, bez szczegółów technicznych. */
export function StatusPage({ code, title, description, icon, actions }: StatusPageProps) {
  return (
    <section className={styles.page} aria-labelledby="status-title">
      <span className={styles.icon} aria-hidden="true">
        {icon}
      </span>
      <p className={styles.code}>Błąd {code}</p>
      <h1 id="status-title">{title}</h1>
      <p className={styles.description}>{description}</p>
      {actions ? <div className={styles.actions}>{actions}</div> : null}
    </section>
  );
}
