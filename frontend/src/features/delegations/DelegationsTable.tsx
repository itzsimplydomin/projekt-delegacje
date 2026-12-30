import { formatDateTime } from '@/shared/lib/wallClock';
import { Table, Tbody, Td, Th, Thead, Tr } from '@/shared/ui/Table/Table';

import { DelegationActions } from './DelegationActions';
import styles from './DelegationsTable.module.css';
import { formatDiet, getDiet } from './diet';
import { type SortDir, type SortField } from './query';
import { type Delegacja } from './schemas';

interface DelegationsTableProps {
  items: readonly Delegacja[];
  showEmployee: boolean;
  sort: SortField;
  dir: SortDir;
  onSort: (field: SortField) => void;
  pdfPendingId: string | null;
  onPdf: (delegation: Delegacja) => void;
  onEdit: (delegation: Delegacja) => void;
  onDelete: (delegation: Delegacja) => void;
}

export function DelegationsTable({
  items,
  showEmployee,
  sort,
  dir,
  onSort,
  pdfPendingId,
  ...actions
}: DelegationsTableProps) {
  const direction = (field: SortField) => (sort === field ? dir : 'none');

  return (
    <Table caption="Lista delegacji">
      <Thead>
        <Tr>
          {showEmployee ? (
            <Th
              sortDirection={direction('pracownik')}
              onSort={() => {
                onSort('pracownik');
              }}
            >
              Pracownik
            </Th>
          ) : null}
          <Th
            sortDirection={direction('miejsce')}
            onSort={() => {
              onSort('miejsce');
            }}
          >
            Miejsce
          </Th>
          <Th
            sortDirection={direction('dataRozpoczecia')}
            onSort={() => {
              onSort('dataRozpoczecia');
            }}
          >
            Rozpoczęcie
          </Th>
          <Th
            sortDirection={direction('dataZakonczenia')}
            onSort={() => {
              onSort('dataZakonczenia');
            }}
          >
            Zakończenie
          </Th>
          <Th>Dieta</Th>
          <Th>Uwagi</Th>
          <Th>
            <span className="sr-only">Akcje</span>
          </Th>
        </Tr>
      </Thead>
      <Tbody>
        {items.map((d) => (
          <Tr key={d.id}>
            {showEmployee ? (
              <Td>
                {d.pracownikImie} {d.pracownikNazwisko}
              </Td>
            ) : null}
            <Td className={styles.place}>{d.miejsce}</Td>
            <Td className={styles.nowrap}>
              <time dateTime={d.dataRozpoczecia}>{formatDateTime(d.dataRozpoczecia)}</time>
            </Td>
            <Td className={styles.nowrap}>
              <time dateTime={d.dataZakonczenia}>{formatDateTime(d.dataZakonczenia)}</time>
            </Td>
            <Td className={styles.diet}>{formatDiet(getDiet(d))}</Td>
            <Td className={styles.notes}>{d.uwagi || '—'}</Td>
            <Td>
              <DelegationActions delegation={d} pdfPending={pdfPendingId === d.id} {...actions} />
            </Td>
          </Tr>
        ))}
      </Tbody>
    </Table>
  );
}
