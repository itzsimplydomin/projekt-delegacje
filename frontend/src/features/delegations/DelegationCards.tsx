import { cx } from '@/shared/lib/cx';
import { formatDateTime } from '@/shared/lib/wallClock';

import { DelegationActions } from './DelegationActions';
import styles from './DelegationCards.module.css';
import { formatDiet, getDiet } from './diet';
import { type Delegacja } from './schemas';

interface DelegationCardsProps {
  items: readonly Delegacja[];
  showEmployee: boolean;
  pdfPendingId: string | null;
  onPdf: (delegation: Delegacja) => void;
  onEdit: (delegation: Delegacja) => void;
  onDelete: (delegation: Delegacja) => void;
}

/** Prezentacja dla wąskich ekranów: karty zamiast tabeli (sortowanie jest w pasku filtrów). */
export function DelegationCards({
  items,
  showEmployee,
  pdfPendingId,
  ...actions
}: DelegationCardsProps) {
  return (
    <ul className={cx(styles.list, 'stagger')} aria-label="Lista delegacji">
      {items.map((d) => (
        <li key={d.id} className={styles.card}>
          <div className={styles.head}>
            <h3 className={styles.place}>{d.miejsce}</h3>
          </div>
          {showEmployee ? (
            <p className={styles.employee}>
              {d.pracownikImie} {d.pracownikNazwisko}
            </p>
          ) : null}
          <dl className={styles.dates}>
            <div>
              <dt>Rozpoczęcie</dt>
              <dd>
                <time dateTime={d.dataRozpoczecia}>{formatDateTime(d.dataRozpoczecia)}</time>
              </dd>
            </div>
            <div>
              <dt>Zakończenie</dt>
              <dd>
                <time dateTime={d.dataZakonczenia}>{formatDateTime(d.dataZakonczenia)}</time>
              </dd>
            </div>
            <div className={styles.diet}>
              <dt>Dieta</dt>
              <dd>{formatDiet(getDiet(d))}</dd>
            </div>
          </dl>
          {d.uwagi ? <p className={styles.notes}>{d.uwagi}</p> : null}
          <div className={styles.footer}>
            <DelegationActions delegation={d} pdfPending={pdfPendingId === d.id} {...actions} />
          </div>
        </li>
      ))}
    </ul>
  );
}
