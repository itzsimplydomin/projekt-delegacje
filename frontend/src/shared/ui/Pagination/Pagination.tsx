import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Button } from '@/shared/ui/Button/Button';

import styles from './Pagination.module.css';

interface PaginationProps {
  page: number;
  pageCount: number;
  total: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

export function Pagination({ page, pageCount, total, pageSize, onPageChange }: PaginationProps) {
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <nav className={styles.pagination} aria-label="Stronicowanie">
      <p className={styles.summary} aria-live="polite">
        {from}–{to} z {total}
      </p>
      {pageCount > 1 ? (
        <div className={styles.controls}>
          <Button
            variant="secondary"
            size="sm"
            icon={<ChevronLeft />}
            disabled={page <= 1}
            onClick={() => {
              onPageChange(page - 1);
            }}
          >
            Poprzednia
          </Button>
          <span className={styles.current}>
            Strona {page} z {pageCount}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={page >= pageCount}
            onClick={() => {
              onPageChange(page + 1);
            }}
          >
            Następna
            <ChevronRight aria-hidden="true" size={20} />
          </Button>
        </div>
      ) : null}
    </nav>
  );
}
