import { X } from 'lucide-react';
import { useCallback, useId, type ReactNode, type SyntheticEvent } from 'react';

import { cx } from '@/shared/lib/cx';
import { IconButton } from '@/shared/ui/Button/IconButton';

import styles from './Dialog.module.css';

interface DialogProps {
  title: string;
  description?: string;
  /** Wywoływane przez Escape, przycisk zamknięcia i kliknięcie w tło. Rodzic decyduje, czy odmówić (np. niezapisane zmiany). */
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  /** Wyłącza zamknięcie przez tło/Escape w trakcie zapisu. */
  dismissible?: boolean;
}

/**
 * Okno modalne oparte na natywnym <dialog>.showModal(): przeglądarka zapewnia pułapkę focusa,
 * `inert` tła i obsługę Escape. Komponent montuje się tylko gdy okno jest otwarte.
 */
export function Dialog({
  title,
  description,
  onClose,
  children,
  footer,
  size = 'md',
  dismissible = true,
}: DialogProps) {
  const titleId = useId();
  const descriptionId = useId();

  // Stabilny ref-callback: otwiera modal po zamontowaniu i oddaje focus wywołującemu po zamknięciu.
  const attach = useCallback((dialog: HTMLDialogElement | null) => {
    if (!dialog) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!dialog.open) dialog.showModal();
    return () => {
      // Modal czyni resztę strony `inert` — fokus można oddać dopiero po jego zamknięciu.
      dialog.close();
      opener?.focus();
    };
  }, []);

  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault(); // zamykanie zawsze przez stan rodzica
    if (dismissible) onClose();
  };

  return (
    // Klik w tło to wygoda dla myszy; odpowiednik klawiaturowy to Escape i przycisk „Zamknij”.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={attach}
      className={cx(styles.dialog, styles[size])}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={handleCancel}
      onClick={(event) => {
        if (dismissible && event.target === event.currentTarget) onClose();
      }}
    >
      <div className={styles.panel}>
        <header className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <IconButton
            label="Zamknij"
            icon={<X />}
            onClick={onClose}
            disabled={!dismissible}
            size="sm"
          />
        </header>
        {description ? (
          <p id={descriptionId} className={styles.description}>
            {description}
          </p>
        ) : null}
        <div className={styles.body}>{children}</div>
        {footer ? <footer className={styles.footer}>{footer}</footer> : null}
      </div>
    </dialog>
  );
}
