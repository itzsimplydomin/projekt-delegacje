import { CalendarPlus, FileText, Inbox, SearchX } from 'lucide-react';
import { Suspense, useEffect, useState } from 'react';

import { getUserMessage } from '@/shared/api/errors';
import { lazyNamed } from '@/shared/lib/lazyNamed';
import { BREAKPOINTS, useMediaQuery } from '@/shared/lib/useMediaQuery';
import { whenIdle } from '@/shared/lib/whenIdle';
import { Alert } from '@/shared/ui/Alert/Alert';
import { Button } from '@/shared/ui/Button/Button';
import { ConfirmDialog } from '@/shared/ui/Dialog/ConfirmDialog';
import { EmptyState } from '@/shared/ui/EmptyState/EmptyState';
import { Pagination } from '@/shared/ui/Pagination/Pagination';
import { Skeleton } from '@/shared/ui/Skeleton/Skeleton';
import { useToast } from '@/shared/ui/Toast/ToastProvider';

import { useDelegationPdf, useDelegations, useDeleteDelegation } from './api';
import { DelegationCards } from './DelegationCards';
import { DelegationsTable } from './DelegationsTable';
import { DelegationsToolbar } from './DelegationsToolbar';
import styles from './DelegationsView.module.css';
import { DietSummary } from './DietSummary';
import {
  applyFilters,
  hasActiveFilters,
  paginate,
  sortDelegations,
  PAGE_SIZE,
  type SortField,
} from './query';
import { type Delegacja } from './schemas';
import { type PersonOption } from './types';
import { useDelegationFilters } from './useDelegationFilters';

/** Okna dialogowe ładują się dopiero przy pierwszym otwarciu (osobne chunki), a w tle są prefetchowane. */
const DelegationFormDialog = lazyNamed(
  () => import('./DelegationFormDialog'),
  'DelegationFormDialog',
);
const MonthlyReportDialog = lazyNamed(() => import('./MonthlyReportDialog'), 'MonthlyReportDialog');

interface DelegationsViewProps {
  /** Administrator widzi delegacje wszystkich pracowników i może tworzyć je w ich imieniu. */
  isAdmin: boolean;
  /** Lista pracowników (tylko administrator) dostarczona przez stronę. */
  people?: readonly PersonOption[];
}

type Dialogs =
  | { kind: 'form'; delegation?: Delegacja }
  | { kind: 'report' }
  | { kind: 'delete'; delegation: Delegacja }
  | null;

export function DelegationsView({ isAdmin, people = [] }: DelegationsViewProps) {
  const { notify } = useToast();
  const delegations = useDelegations();
  const { filters, update, reset, now } = useDelegationFilters();
  const pdf = useDelegationPdf();
  const remove = useDeleteDelegation();
  const [dialog, setDialog] = useState<Dialogs>(null);
  const [resetToken, setResetToken] = useState(0);
  const isWide = useMediaQuery(BREAKPOINTS.md);

  useEffect(
    () =>
      whenIdle(() => {
        DelegationFormDialog.preload();
        MonthlyReportDialog.preload();
      }),
    [],
  );

  const closeDialog = () => {
    setDialog(null);
  };

  const handlePdf = (delegation: Delegacja) => {
    pdf.mutate(delegation.id, {
      onError: (error) => {
        notify('error', getUserMessage(error));
      },
    });
  };

  const handleDelete = (delegation: Delegacja) => {
    remove.mutate(delegation.id, {
      onSuccess: () => {
        notify('success', 'Usunięto delegację.');
        closeDialog();
      },
      onError: (error) => {
        notify('error', getUserMessage(error));
        closeDialog();
      },
    });
  };

  const handleSort = (field: SortField) => {
    update(
      filters.sort === field
        ? { dir: filters.dir === 'asc' ? 'desc' : 'asc' }
        : { sort: field, dir: 'asc' },
    );
  };

  const resetFilters = () => {
    reset();
    setResetToken((token) => token + 1);
  };

  // Domyślnie widać tylko bieżący miesiąc — to pozwala zobaczyć całą historię jednym kliknięciem.
  const showAll = () => {
    update({ q: '', pracownik: '', od: '', do: '' });
    setResetToken((token) => token + 1);
  };

  const all = delegations.data ?? [];
  const filtered = sortDelegations(applyFilters(all, filters), filters.sort, filters.dir);
  const page = paginate(filtered, filters.strona);
  const listProps = {
    items: page.items,
    showEmployee: isAdmin,
    pdfPendingId: pdf.isPending ? pdf.variables : null,
    onPdf: handlePdf,
    onEdit: (delegation: Delegacja) => {
      setDialog({ kind: 'form', delegation });
    },
    onDelete: (delegation: Delegacja) => {
      setDialog({ kind: 'delete', delegation });
    },
  };

  return (
    <div className={styles.view}>
      <header className={styles.header}>
        <div>
          <h1>Delegacje</h1>
          <p className={styles.subtitle}>
            {isAdmin ? 'Delegacje wszystkich pracowników.' : 'Twoje delegacje służbowe.'}
          </p>
        </div>
        <div className={styles.actions}>
          <Button
            variant="secondary"
            icon={<FileText />}
            onClick={() => {
              setDialog({ kind: 'report' });
            }}
          >
            Raport miesięczny
          </Button>
          <Button
            icon={<CalendarPlus />}
            onClick={() => {
              setDialog({ kind: 'form' });
            }}
          >
            Nowa delegacja
          </Button>
        </div>
      </header>

      {delegations.isPending ? (
        <div aria-busy="true" className={styles.skeletons}>
          <p className="sr-only" role="status">
            Ładowanie delegacji…
          </p>
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} height="var(--space-12)" />
          ))}
        </div>
      ) : delegations.isError ? (
        <Alert
          tone="error"
          title="Nie udało się pobrać delegacji"
          action={
            <Button
              variant="secondary"
              size="sm"
              loading={delegations.isFetching}
              onClick={() => void delegations.refetch()}
            >
              Spróbuj ponownie
            </Button>
          }
        >
          {getUserMessage(delegations.error)}
        </Alert>
      ) : all.length === 0 ? (
        <EmptyState
          icon={<Inbox />}
          title="Brak delegacji"
          description={
            isAdmin
              ? 'Nikt jeszcze nie dodał delegacji.'
              : 'Dodaj swoją pierwszą delegację służbową.'
          }
          action={
            <Button
              icon={<CalendarPlus />}
              onClick={() => {
                setDialog({ kind: 'form' });
              }}
            >
              Nowa delegacja
            </Button>
          }
        />
      ) : (
        <>
          <DelegationsToolbar
            filters={filters}
            filtersActive={hasActiveFilters(filters, now)}
            people={isAdmin ? people : []}
            resetToken={resetToken}
            onChange={update}
            onReset={resetFilters}
          />

          <p className="sr-only" role="status">
            Znaleziono {filtered.length} delegacji.
          </p>

          <DietSummary
            items={filtered}
            scope={hasActiveFilters(filters, now) ? 'dla wybranych filtrów' : 'w bieżącym miesiącu'}
          />

          {filtered.length === 0 ? (
            <EmptyState
              icon={<SearchX />}
              title="Brak wyników"
              description="Żadna delegacja nie spełnia wybranych filtrów. Domyślnie widoczny jest bieżący miesiąc."
              action={
                <Button variant="secondary" onClick={showAll}>
                  Pokaż wszystkie delegacje
                </Button>
              }
            />
          ) : isWide ? (
            <DelegationsTable
              {...listProps}
              sort={filters.sort}
              dir={filters.dir}
              onSort={handleSort}
            />
          ) : (
            <DelegationCards {...listProps} />
          )}

          <Pagination
            page={page.page}
            pageCount={page.pageCount}
            total={page.total}
            pageSize={PAGE_SIZE}
            onPageChange={(next) => {
              update({ strona: next });
              window.scrollTo({ top: 0 });
            }}
          />
        </>
      )}

      <Suspense fallback={null}>
        {dialog?.kind === 'form' ? (
          <DelegationFormDialog
            {...(dialog.delegation ? { delegation: dialog.delegation } : {})}
            {...(isAdmin ? { people } : {})}
            onClose={closeDialog}
          />
        ) : null}
        {dialog?.kind === 'report' ? (
          <MonthlyReportDialog {...(isAdmin ? { people } : {})} onClose={closeDialog} />
        ) : null}
      </Suspense>
      {dialog?.kind === 'delete' ? (
        <ConfirmDialog
          title="Usunąć delegację?"
          description={`Delegacja „${dialog.delegation.miejsce}” zostanie trwale usunięta. Tej operacji nie można cofnąć.`}
          confirmLabel="Usuń"
          tone="danger"
          pending={remove.isPending}
          onConfirm={() => {
            handleDelete(dialog.delegation);
          }}
          onCancel={closeDialog}
        />
      ) : null}
    </div>
  );
}
