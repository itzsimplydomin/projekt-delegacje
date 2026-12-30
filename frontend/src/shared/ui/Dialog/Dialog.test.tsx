import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ConfirmDialog } from './ConfirmDialog';
import { Dialog } from './Dialog';

describe('Dialog', () => {
  it('otwiera się jako modal z tytułem i opisem dla czytników', () => {
    render(
      <Dialog title="Nowa delegacja" description="Uzupełnij dane" onClose={() => undefined}>
        treść
      </Dialog>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Nowa delegacja' });
    expect(dialog).toHaveAttribute('open');
    expect(dialog).toHaveAccessibleDescription('Uzupełnij dane');
  });

  it('zamyka przyciskiem „Zamknij”', async () => {
    const onClose = vi.fn();
    render(
      <Dialog title="T" onClose={onClose}>
        x
      </Dialog>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Zamknij' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('Escape (zdarzenie cancel) wywołuje onClose zamiast zamykać natywnie', () => {
    const onClose = vi.fn();
    render(
      <Dialog title="T" onClose={onClose}>
        x
      </Dialog>,
    );
    const dialog = screen.getByRole('dialog');
    const notPrevented = fireEvent(dialog, new Event('cancel', { cancelable: true }));
    expect(notPrevented).toBe(false); // preventDefault — zamykanie sterowane stanem rodzica
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('nie zamyka się, gdy dismissible=false (trwa zapis)', () => {
    const onClose = vi.fn();
    render(
      <Dialog title="T" onClose={onClose} dismissible={false}>
        x
      </Dialog>,
    );
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('oddaje fokus elementowi, który otworzył okno', () => {
    const opener = document.createElement('button');
    document.body.append(opener);
    opener.focus();
    const { unmount } = render(
      <Dialog title="T" onClose={() => undefined}>
        x
      </Dialog>,
    );
    opener.blur();
    unmount();
    expect(opener).toHaveFocus();
    opener.remove();
  });
});

describe('ConfirmDialog', () => {
  it('blokuje przyciski w trakcie wykonywania akcji', () => {
    render(
      <ConfirmDialog
        title="Usunąć?"
        description="Tej operacji nie można cofnąć."
        confirmLabel="Usuń"
        pending
        onConfirm={() => undefined}
        onCancel={() => undefined}
      />,
    );
    expect(screen.getByRole('button', { name: 'Usuń' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Anuluj' })).toBeDisabled();
  });
});
