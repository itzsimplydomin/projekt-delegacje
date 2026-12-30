import { ChevronDown, X } from 'lucide-react';

import { Button } from '@/shared/ui/Button/Button';
import { Input } from '@/shared/ui/Field/Input';
import { Select } from '@/shared/ui/Field/Select';

import styles from './DelegationsToolbar.module.css';
import { SORT_FIELDS, type Filters, type SortField } from './query';
import { type PersonOption } from './types';

interface DelegationsToolbarProps {
  filters: Filters;
  /** Filtry różnią się od domyślnych — pokazuje „Wyczyść filtry”. */
  filtersActive: boolean;
  people: readonly PersonOption[];
  /** Zmiana tej wartości przemontowuje pole wyszukiwania (czyszczenie filtrów). */
  resetToken: number;
  onChange: (patch: Partial<Filters>) => void;
  onReset: () => void;
}

const SORT_LABELS: Record<SortField, string> = {
  dataRozpoczecia: 'Data rozpoczęcia',
  dataZakonczenia: 'Data zakończenia',
  miejsce: 'Miejsce',
  pracownik: 'Pracownik',
};

export function DelegationsToolbar({
  filters,
  filtersActive,
  people,
  resetToken,
  onChange,
  onReset,
}: DelegationsToolbarProps) {
  const sortOptions = SORT_FIELDS.filter((field) => field !== 'pracownik' || people.length > 0);

  return (
    <section className={styles.toolbar} aria-label="Filtry delegacji">
      <div className={styles.row}>
        <Input
          key={resetToken}
          label="Szukaj"
          type="search"
          placeholder="Miejsce, pracownik, uwagi…"
          defaultValue={filters.q}
          onChange={(event) => {
            onChange({ q: event.target.value });
          }}
        />
      </div>

      <div className={styles.dates}>
        <Input
          label="Od dnia"
          type="date"
          value={filters.od}
          max={filters.do || undefined}
          onChange={(event) => {
            onChange({ od: event.target.value });
          }}
        />
        <Input
          label="Do dnia"
          type="date"
          value={filters.do}
          min={filters.od || undefined}
          onChange={(event) => {
            onChange({ do: event.target.value });
          }}
        />
      </div>

      <details className={styles.more} open={Boolean(filters.pracownik) || undefined}>
        <summary className={styles.summary}>
          Pracownik i sortowanie
          <ChevronDown aria-hidden="true" size={20} className={styles.chevron} />
        </summary>
        <div className={styles.grid}>
          {people.length > 0 ? (
            <Select
              label="Pracownik"
              value={filters.pracownik}
              onChange={(event) => {
                onChange({ pracownik: event.target.value });
              }}
            >
              <option value="">Wszyscy</option>
              {people.map((p) => (
                <option key={p.email} value={p.email}>
                  {p.label}
                </option>
              ))}
            </Select>
          ) : null}
          <Select
            label="Sortuj według"
            value={filters.sort}
            onChange={(event) => {
              onChange({ sort: event.target.value as SortField });
            }}
          >
            {sortOptions.map((field) => (
              <option key={field} value={field}>
                {SORT_LABELS[field]}
              </option>
            ))}
          </Select>
          <Select
            label="Kierunek"
            value={filters.dir}
            onChange={(event) => {
              onChange({ dir: event.target.value === 'asc' ? 'asc' : 'desc' });
            }}
          >
            <option value="desc">Od najnowszych / Z → A</option>
            <option value="asc">Od najstarszych / A → Z</option>
          </Select>
        </div>
      </details>

      {filtersActive ? (
        <div>
          <Button variant="ghost" size="sm" icon={<X />} onClick={onReset}>
            Wyczyść filtry
          </Button>
        </div>
      ) : null}
    </section>
  );
}
