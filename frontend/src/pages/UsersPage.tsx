import { UsersView } from '@/features/admin';
import { useSession } from '@/features/auth';

export function UsersPage() {
  const session = useSession();
  return (
    <>
      <title>Użytkownicy — Delegacje</title>
      <UsersView currentEmail={session.email} />
    </>
  );
}
