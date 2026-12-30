import { Ban, FileQuestion, ServerCrash } from 'lucide-react';
import { isRouteErrorResponse, Link, useRouteError } from 'react-router';

import { Button } from '@/shared/ui/Button/Button';

import { StatusPage } from './StatusPage';

function HomeLink() {
  return (
    <Link to="/" style={{ textDecoration: 'none' }}>
      <Button variant="primary" tabIndex={-1}>
        Wróć na stronę główną
      </Button>
    </Link>
  );
}

export function ForbiddenPage() {
  return (
    <StatusPage
      code="403"
      icon={<Ban />}
      title="Brak dostępu"
      description="Nie masz uprawnień do wyświetlenia tej strony. Jeśli uważasz, że to pomyłka, skontaktuj się z administratorem."
      actions={<HomeLink />}
    />
  );
}

export function NotFoundPage() {
  return (
    <StatusPage
      code="404"
      icon={<FileQuestion />}
      title="Nie znaleziono strony"
      description="Adres jest nieprawidłowy lub strona została przeniesiona."
      actions={<HomeLink />}
    />
  );
}

/** Błędy renderowania i ładowania modułów. Szczegóły trafiają tylko do konsoli, nigdy do użytkownika. */
export function RouteErrorPage() {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />;
  if (isRouteErrorResponse(error) && error.status === 403) return <ForbiddenPage />;

  console.error('Błąd trasy', error);
  return (
    <StatusPage
      code="500"
      icon={<ServerCrash />}
      title="Coś poszło nie tak"
      description="Wystąpił nieoczekiwany błąd. Odśwież stronę — jeśli problem się powtarza, spróbuj ponownie później."
      actions={
        <Button
          onClick={() => {
            window.location.reload();
          }}
        >
          Odśwież stronę
        </Button>
      }
    />
  );
}
