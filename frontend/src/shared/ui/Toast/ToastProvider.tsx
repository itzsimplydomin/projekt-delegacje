import { X } from 'lucide-react';
import { createContext, use, useCallback, useMemo, useRef, useState, type ReactNode } from 'react';

import { Alert, type AlertTone } from '@/shared/ui/Alert/Alert';
import { IconButton } from '@/shared/ui/Button/IconButton';

import styles from './Toast.module.css';

interface ToastItem {
  id: number;
  tone: AlertTone;
  message: string;
}

interface ToastApi {
  notify: (tone: AlertTone, message: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

const SUCCESS_TIMEOUT_MS = 5000;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (tone: AlertTone, message: string) => {
      const id = nextId.current++;
      setItems((current) => [...current.slice(-2), { id, tone, message }]);
      // Sukces znika sam; błędy i ostrzeżenia zostają do zamknięcia (WCAG 2.2.1).
      if (tone === 'success' || tone === 'info') {
        window.setTimeout(() => {
          dismiss(id);
        }, SUCCESS_TIMEOUT_MS);
      }
    },
    [dismiss],
  );

  const api = useMemo<ToastApi>(() => ({ notify }), [notify]);

  return (
    <ToastContext value={api}>
      {children}
      {/* Region live istnieje cały czas, żeby czytniki ogłaszały nowe wpisy bez kradzieży fokusu */}
      <div className={styles.region} role="region" aria-label="Powiadomienia" aria-live="polite">
        {items.map((item) => (
          <div key={item.id} className={styles.toast}>
            <div className={styles.content}>
              <Alert tone={item.tone}>{item.message}</Alert>
            </div>
            <IconButton
              label="Zamknij powiadomienie"
              icon={<X />}
              size="sm"
              onClick={() => {
                dismiss(item.id);
              }}
            />
          </div>
        ))}
      </div>
    </ToastContext>
  );
}

export function useToast(): ToastApi {
  const context = use(ToastContext);
  if (!context) throw new Error('useToast wymaga ToastProvider');
  return context;
}
