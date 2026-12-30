import { ServerCrash } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';

import { StatusPage } from '@/pages/StatusPage';
import { Button } from '@/shared/ui/Button/Button';

interface State {
  failed: boolean;
}

/** Ostatnia linia obrony: błędy poza routerem (providery, powłoka). Użytkownik nie widzi szczegółów technicznych. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  override state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Nieobsłużony błąd aplikacji', error, info.componentStack);
  }

  override render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return (
      <StatusPage
        code="500"
        icon={<ServerCrash />}
        title="Coś poszło nie tak"
        description="Aplikacja napotkała nieoczekiwany błąd. Odśwież stronę, aby spróbować ponownie."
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
}
