import { useUsers } from '@/features/admin';
import { useAuth } from '@/features/auth';
import { DelegationsView, type PersonOption } from '@/features/delegations';

/** Strona składa dwie funkcjonalności: lista pracowników (admin) zasila filtry i formularze delegacji. */
export function DelegationsPage() {
  const { isAdmin } = useAuth();
  const users = useUsers({ enabled: isAdmin });
  const people: PersonOption[] = (users.data ?? []).map((u) => ({
    email: u.email,
    label: `${u.imie} ${u.nazwisko}`.trim() || u.email,
  }));

  return (
    <>
      <title>Delegacje — Delegacje</title>
      <DelegationsView isAdmin={isAdmin} people={people} />
    </>
  );
}
