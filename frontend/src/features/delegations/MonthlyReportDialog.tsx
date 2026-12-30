import { zodResolver } from '@hookform/resolvers/zod';
import { FileDown } from 'lucide-react';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { getUserMessage, isApiError } from '@/shared/api/errors';
import { Alert } from '@/shared/ui/Alert/Alert';
import { Button } from '@/shared/ui/Button/Button';
import { Dialog } from '@/shared/ui/Dialog/Dialog';
import { Input } from '@/shared/ui/Field/Input';
import { Select } from '@/shared/ui/Field/Select';
import { useToast } from '@/shared/ui/Toast/ToastProvider';

import { useMonthlyPdf } from './api';
import styles from './DelegationFormDialog.module.css';
import { type PersonOption } from './types';

const MIN_YEAR = 2000;
const MAX_YEAR = 2100;

const schema = z.object({
  year: z.coerce
    .number<string>({ error: 'Podaj rok.' })
    .int('Podaj rok.')
    .min(MIN_YEAR, `Rok od ${MIN_YEAR}.`)
    .max(MAX_YEAR, `Rok do ${MAX_YEAR}.`),
  month: z.coerce.number<string>().int().min(1).max(12),
  userEmail: z.string(),
});
type FormInput = z.input<typeof schema>;

const monthName = (month: number) => {
  const name = new Intl.DateTimeFormat('pl', { month: 'long' }).format(
    new Date(2026, month - 1, 1),
  );
  return name.charAt(0).toUpperCase() + name.slice(1);
};

interface MonthlyReportDialogProps {
  /** Tylko administrator: można ograniczyć raport do jednego pracownika. */
  people?: readonly PersonOption[];
  onClose: () => void;
}

export function MonthlyReportDialog({ people = [], onClose }: MonthlyReportDialogProps) {
  const formId = useId();
  const { notify } = useToast();
  const report = useMonthlyPdf();
  const [message, setMessage] = useState<{ tone: 'warning' | 'error'; text: string } | null>(null);
  const now = new Date();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormInput, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      year: String(now.getFullYear()),
      month: String(now.getMonth() + 1),
      userEmail: '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setMessage(null);
    try {
      await report.mutateAsync(values);
      notify('success', 'Raport miesięczny został pobrany.');
      onClose();
    } catch (error) {
      // 404 "Brak delegacji" to normalny wynik (pusty miesiąc), a nie awaria.
      setMessage(
        isApiError(error) && error.kind === 'not-found'
          ? { tone: 'warning', text: 'Brak delegacji zakończonych w wybranym miesiącu.' }
          : { tone: 'error', text: getUserMessage(error) },
      );
    }
  });

  return (
    <Dialog
      title="Raport miesięczny (PDF)"
      description="Raport obejmuje delegacje, które zakończyły się w wybranym miesiącu."
      onClose={onClose}
      dismissible={!report.isPending}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={report.isPending}>
            Anuluj
          </Button>
          <Button type="submit" form={formId} icon={<FileDown />} loading={report.isPending}>
            Pobierz raport
          </Button>
        </>
      }
    >
      <form
        id={formId}
        onSubmit={(event) => void onSubmit(event)}
        noValidate
        className={styles.form}
      >
        {message ? <Alert tone={message.tone} title={message.text} /> : null}
        <div className={styles.dates}>
          <Select label="Miesiąc" {...register('month')}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>
                {monthName(m)}
              </option>
            ))}
          </Select>
          <Input
            label="Rok"
            type="number"
            inputMode="numeric"
            min={MIN_YEAR}
            max={MAX_YEAR}
            error={errors.year?.message}
            {...register('year')}
          />
        </div>
        {people.length > 0 ? (
          <Select label="Pracownik" {...register('userEmail')}>
            <option value="">Wszyscy pracownicy</option>
            {people.map((p) => (
              <option key={p.email} value={p.email}>
                {p.label}
              </option>
            ))}
          </Select>
        ) : null}
      </form>
    </Dialog>
  );
}
