import { WifiOff } from 'lucide-react';
import { useSyncExternalStore } from 'react';

import styles from './OfflineBanner.module.css';

function subscribe(onChange: () => void) {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}

export function OfflineBanner() {
  const online = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
  if (online) return null;
  return (
    <div role="status" className={styles.banner}>
      <WifiOff aria-hidden="true" size={20} />
      <span>Brak połączenia z internetem. Zmiany mogą nie zostać zapisane.</span>
    </div>
  );
}
