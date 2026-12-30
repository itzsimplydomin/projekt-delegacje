import { LogOut } from 'lucide-react';
import { useNavigate } from 'react-router';

import { ChangePasswordForm, useAuth, useSession } from '@/features/auth';
import { cx } from '@/shared/lib/cx';
import { Button } from '@/shared/ui/Button/Button';

import styles from './SettingsPage.module.css';

export function SettingsPage() {
  const session = useSession();
  const { signOut, isAdmin } = useAuth();
  const navigate = useNavigate();

  return (
    <div className={cx(styles.page, 'stagger')}>
      <title>Ustawienia — Delegacje</title>
      <h1>Ustawienia</h1>

      <section className={styles.card} aria-labelledby="account-title">
        <h2 id="account-title">Konto</h2>
        <dl className={styles.details}>
          <div>
            <dt>Adres email</dt>
            <dd>{session.email}</dd>
          </div>
          <div>
            <dt>Rola</dt>
            <dd>{isAdmin ? 'Administrator' : 'Użytkownik'}</dd>
          </div>
        </dl>
        <div>
          <Button
            variant="secondary"
            icon={<LogOut />}
            onClick={() => {
              signOut();
              void navigate('/login', { replace: true });
            }}
          >
            Wyloguj się
          </Button>
        </div>
      </section>

      <section className={styles.card} aria-labelledby="password-title">
        <h2 id="password-title">Zmiana hasła</h2>
        <ChangePasswordForm />
      </section>
    </div>
  );
}
