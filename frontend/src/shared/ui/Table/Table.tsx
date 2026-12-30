import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { type ComponentPropsWithRef, type ReactNode } from 'react';

import { cx } from '@/shared/lib/cx';

import styles from './Table.module.css';

export type SortDirection = 'asc' | 'desc';

interface TableProps extends ComponentPropsWithRef<'table'> {
  /** Nazwa dla czytników ekranu; przewijany kontener też jest dostępny z klawiatury. */
  caption: string;
}

/** Przewijany poziomo kontener: na wąskich ekranach tabela nie rozpycha strony. */
export function Table({ caption, className, children, ...rest }: TableProps) {
  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- region przewijany musi być dostępny z klawiatury (WCAG 2.1.1)
    <div className={styles.container} role="region" aria-label={caption} tabIndex={0}>
      <table {...rest} className={cx(styles.table, className)}>
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  );
}

interface ThProps extends ComponentPropsWithRef<'th'> {
  /** Aktualny kierunek sortowania tej kolumny; undefined = kolumna niesortowalna. */
  sortDirection?: SortDirection | 'none';
  onSort?: () => void;
  children: ReactNode;
}

export function Th({ sortDirection, onSort, children, className, ...rest }: ThProps) {
  const sortable = sortDirection !== undefined && onSort !== undefined;
  const ariaSort = !sortable
    ? undefined
    : sortDirection === 'asc'
      ? 'ascending'
      : sortDirection === 'desc'
        ? 'descending'
        : 'none';
  const Icon =
    sortDirection === 'asc' ? ArrowUp : sortDirection === 'desc' ? ArrowDown : ChevronsUpDown;

  return (
    <th {...rest} scope="col" aria-sort={ariaSort} className={cx(styles.th, className)}>
      {sortable ? (
        <button type="button" className={styles.sortButton} onClick={onSort}>
          {children}
          <Icon aria-hidden="true" size={16} />
        </button>
      ) : (
        children
      )}
    </th>
  );
}

export const Thead = (props: ComponentPropsWithRef<'thead'>) => <thead {...props} />;
/** Wiersze wjeżdżają kolejno (klasa globalna .stagger — patrz global.css). */
export const Tbody = ({ className, ...rest }: ComponentPropsWithRef<'tbody'>) => (
  <tbody {...rest} className={cx('stagger', className)} />
);
export const Tr = ({ className, ...rest }: ComponentPropsWithRef<'tr'>) => (
  <tr {...rest} className={cx(styles.tr, className)} />
);
export const Td = ({ className, ...rest }: ComponentPropsWithRef<'td'>) => (
  <td {...rest} className={cx(styles.td, className)} />
);
