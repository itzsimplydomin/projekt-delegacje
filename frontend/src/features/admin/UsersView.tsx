import { CalendarDays, KeyRound, Trash2, UserPlus, Users } from 'lucide-react';
import { Suspense, useEffect, useState } from 'react';
import { Link } from 'react-router';

import { getUserMessage } from '@/shared/api/errors';
import { cx } from '@/shared/lib/cx';
import { lazyNamed } from '@/shared/lib/lazyNamed';
import { BREAKPOINTS, useMediaQuery } from '@/shared/lib/useMediaQuery';
import { whenIdle } from '@/shared/lib/whenIdle';
import { Alert } from '@/shared/ui/Alert/Alert';
import { Badge } from '@/shared/ui/Badge/Badge';
import { Button } from '@/shared/ui/Button/Button';
import { IconButton } from '@/shared/ui/Button/IconButton';
import { ConfirmDialog } from '@/shared/ui/Dialog/ConfirmDialog';
import { EmptyState } from '@/shared/ui/EmptyState/EmptyState';
import { Skeleton } from '@/shared/ui/Skeleton/Skeleton';
import { Table, Tbody, Td, Th, Thead, Tr } from '@/shared/ui/Table/Table';
import { useToast } from '@/shared/ui/Toast/ToastProvider';

import styles from './Admin.module.css';
import { useDeleteUser, useUsers } from './api';
import { ROLE_LABELS, type AdminUser } from './schemas';

/** Okna dialogowe ładują się dopiero przy pierwszym otwarciu (osobne chunki), a w tle są prefetchowane. */
const RegisterUserDialog = lazyNamed(() => import('./RegisterUserDialog'), 'RegisterUserDialog');
const ResetPasswordDialog = lazyNamed(() => import('./ResetPasswordDialog'), 'ResetPasswordDialog');

type Dialogs =
  | { kind: 'register' }
  | { kind: 'reset'; user: AdminUser }
  | { kind: 'delete'; user: AdminUser }
  | null;

interface UsersViewProps {
  /** Email zalogowanego administratora — nie można usunąć własnego konta (backend też to blokuje). */
  currentEmail: string;
}

export function UsersView({ currentEmail }: UsersViewProps) {
  const { notify } = useToast();
  const users = useUsers();
  const remove = useDeleteUser();
  const [dialog, setDialog] = useState<Dialogs>(null);
  const isWide = useMediaQuery(BREAKPOINTS.md);

  useEffect(
    () =>
      whenIdle(() => {
        RegisterUserDialog.preload();
        ResetPasswordDialog.preload();
      }),
    [],
  );

  const closeDialog = () => {
    setDialog(null);
  };
  const isSelf = (user: AdminUser) => user.email.toLowerCase() === currentEmail.toLowerCase();

  const actionsFor = (user: AdminUser) => (
    <div className={styles.actions}>
      <Link
        className={styles.link}
        to={`/delegacje?pracownik=${encodeURIComponent(user.email)}`}
        aria-label={`Delegacje użytkownika ${user.imie} ${user.nazwisko}`}
      >
        <CalendarDays aria-hidden="true" size={20} />
        <span className={styles.linkText}>Delegacje</span>
      </Link>
      <IconButton
        label={`Zresetuj hasło: ${user.email}`}
        icon={<KeyRound />}
        onClick={() => {
          setDialog({ kind: 'reset', user });
        }}
      />
      <IconButton
        label={
          isSelf(user) ? 'Nie możesz usunąć własnego konta' : `Usuń użytkownika: ${user.email}`
        }
        icon={<Trash2 />}
        disabled={isSelf(user)}
        onClick={() => {
          setDialog({ kind: 'delete', user });
        }}
      />
    </div>
  );

  const roleBadge = (user: AdminUser) => (
    <Badge tone={user.rola === 'Admin' ? 'info' : 'neutral'}>{ROLE_LABELS[user.rola]}</Badge>
  );

  return (
    <div className={styles.view}>
      <header className={styles.header}>
        <div>
          <h1>Użytkownicy</h1>
          <p className={styles.subtitle}>Zarządzaj kontami pracowników.</p>
        </div>
        <Button
          className={styles.addButton}
          icon={<UserPlus />}
          onClick={() => {
            setDialog({ kind: 'register' });
          }}
        >
          Nowy użytkownik
        </Button>
      </header>

      {users.isPending ? (
        <div aria-busy="true" className={styles.skeletons}>
          <p className="sr-only" role="status">
            Ładowanie użytkowników…
          </p>
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} height="var(--space-12)" />
          ))}
        </div>
      ) : users.isError ? (
        <Alert
          tone="error"
          title="Nie udało się pobrać użytkowników"
          action={
            <Button
              variant="secondary"
              size="sm"
              loading={users.isFetching}
              onClick={() => void users.refetch()}
            >
              Spróbuj ponownie
            </Button>
          }
        >
          {getUserMessage(users.error)}
        </Alert>
      ) : users.data.length === 0 ? (
        <EmptyState icon={<Users />} title="Brak użytkowników" />
      ) : isWide ? (
        <Table caption="Lista użytkowników">
          <Thead>
            <Tr>
              <Th>Imię i nazwisko</Th>
              <Th>Email</Th>
              <Th>Rola</Th>
              <Th>
                <span className="sr-only">Akcje</span>
              </Th>
            </Tr>
          </Thead>
          <Tbody>
            {users.data.map((user) => (
              <Tr key={user.email}>
                <Td>
                  {user.imie} {user.nazwisko}
                </Td>
                <Td>{user.email}</Td>
                <Td>{roleBadge(user)}</Td>
                <Td>{actionsFor(user)}</Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      ) : (
        <ul className={cx(styles.cards, 'stagger')} aria-label="Lista użytkowników">
          {users.data.map((user) => (
            <li key={user.email} className={styles.card}>
              <div className={styles.cardHead}>
                <h2 className={styles.name}>
                  {user.imie} {user.nazwisko}
                </h2>
                {roleBadge(user)}
              </div>
              <p className={styles.email}>{user.email}</p>
              {actionsFor(user)}
            </li>
          ))}
        </ul>
      )}

      <Suspense fallback={null}>
        {dialog?.kind === 'register' ? <RegisterUserDialog onClose={closeDialog} /> : null}
        {dialog?.kind === 'reset' ? (
          <ResetPasswordDialog email={dialog.user.email} onClose={closeDialog} />
        ) : null}
      </Suspense>
      {dialog?.kind === 'delete' ? (
        <ConfirmDialog
          title="Usunąć użytkownika?"
          description={`Konto ${dialog.user.email} oraz wszystkie jego delegacje zostaną trwale usunięte.`}
          confirmLabel="Usuń użytkownika"
          tone="danger"
          pending={remove.isPending}
          onConfirm={() => {
            remove.mutate(dialog.user.email, {
              onSuccess: () => {
                notify('success', 'Usunięto użytkownika i jego delegacje.');
                closeDialog();
              },
              onError: (error) => {
                notify('error', getUserMessage(error));
                closeDialog();
              },
            });
          }}
          onCancel={closeDialog}
        />
      ) : null}
    </div>
  );
}
