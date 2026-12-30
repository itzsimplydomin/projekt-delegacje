import { BriefcaseBusiness } from 'lucide-react';
import { Navigate, useSearchParams } from 'react-router';

import { LoginForm, useAuth } from '@/features/auth';
import { cx } from '@/shared/lib/cx';
import { safeRedirectPath } from '@/shared/lib/safeRedirect';

import styles from './LoginPage.module.css';

export function LoginPage() {
  const { session } = useAuth();
  const [params] = useSearchParams();
  // Jedyne miejsce przekierowania po zalogowaniu: reaguje na pojawienie się sesji i uwzględnia returnTo.
  if (session) return <Navigate to={safeRedirectPath(params.get('returnTo'))} replace />;

  return (
    <main className={styles.page}>
      <title>Logowanie — Delegacje</title>
      <div className={cx(styles.card, 'stagger', 'page-enter')}>
        <div className={styles.brand}>
          <span className={styles.mark}>
            <BriefcaseBusiness aria-hidden="true" size={28} />
          </span>
          <h1>Delegacje</h1>
        </div>
        <p className={styles.lead}>Zaloguj się, aby zarządzać delegacjami służbowymi.</p>
        <LoginForm />
      </div>
    </main>
  );
}
