import { zodResolver } from '@hookform/resolvers/zod';
import { Save } from 'lucide-react';
import { useId, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';

import { applyApiErrors } from '@/shared/lib/forms';
import { nowWallClock } from '@/shared/lib/wallClock';
import { Alert } from '@/shared/ui/Alert/Alert';
import { Button } from '@/shared/ui/Button/Button';
import { ConfirmDialog } from '@/shared/ui/Dialog/ConfirmDialog';
import { Dialog } from '@/shared/ui/Dialog/Dialog';
import { Input, Textarea } from '@/shared/ui/Field/Input';
import { Select } from '@/shared/ui/Field/Select';
import { useToast } from '@/shared/ui/Toast/ToastProvider';

import { useCreateDelegation, useUpdateDelegation } from './api';
import styles from './DelegationFormDialog.module.css';
import { delegationFormSchema, MAX_NOTES_LENGTH, type DelegationFormValues } from './formSchema';
import { type Delegacja } from './schemas';
import { type PersonOption } from './types';

interface DelegationFormDialogProps {
  /** Brak = tworzenie nowej delegacji. */
  delegation?: Delegacja;
  /** Tylko administrator: lista pracowników, dla których można utworzyć delegację. */
  people?: readonly PersonOption[];
  onClose: () => void;
}

const FIELDS = ['miejsce', 'dataRozpoczecia', 'dataZakonczenia', 'uwagi', 'userEmail'] as const;

function defaultValues(delegation: Delegacja | undefined): DelegationFormValues {
  if (delegation) {
    return {
      miejsce: delegation.miejsce,
      dataRozpoczecia: delegation.dataRozpoczecia,
      dataZakonczenia: delegation.dataZakonczenia,
      uwagi: delegation.uwagi,
      userEmail: '',
    };
  }
  const today = nowWallClock().slice(0, 10);
  return {
    miejsce: '',
    dataRozpoczecia: `${today}T08:00`,
    dataZakonczenia: `${today}T16:00`,
    uwagi: '',
    userEmail: '',
  };
}

export function DelegationFormDialog({
  delegation,
  people = [],
  onClose,
}: DelegationFormDialogProps) {
  const formId = useId();
  const { notify } = useToast();
  const create = useCreateDelegation();
  const update = useUpdateDelegation(delegation?.id ?? '');
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const isEdit = delegation !== undefined;
  const pending = create.isPending || update.isPending;

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isDirty },
  } = useForm<DelegationFormValues>({
    resolver: zodResolver(delegationFormSchema),
    defaultValues: defaultValues(delegation),
  });

  const notesLength = useWatch({ control, name: 'uwagi' }).length;
  const start = useWatch({ control, name: 'dataRozpoczecia' });

  const requestClose = () => {
    if (isDirty && !pending) setConfirmDiscard(true);
    else onClose();
  };

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const input = { ...values, miejsce: values.miejsce.trim() };
    try {
      if (isEdit) await update.mutateAsync(input);
      else await create.mutateAsync(input);
      notify('success', isEdit ? 'Zapisano zmiany w delegacji.' : 'Dodano delegację.');
      onClose();
    } catch (error) {
      setFormError(applyApiErrors(error, setError, FIELDS));
    }
  });

  return (
    <>
      <Dialog
        title={isEdit ? 'Edytuj delegację' : 'Nowa delegacja'}
        onClose={requestClose}
        dismissible={!pending}
        footer={
          <>
            <Button variant="secondary" onClick={requestClose} disabled={pending}>
              Anuluj
            </Button>
            <Button type="submit" form={formId} icon={<Save />} loading={pending}>
              {isEdit ? 'Zapisz zmiany' : 'Dodaj delegację'}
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
          {formError ? <Alert tone="error" title={formError} /> : null}

          {!isEdit && people.length > 0 ? (
            <Select
              label="Pracownik"
              hint="Domyślnie delegacja zostanie utworzona dla Ciebie."
              {...register('userEmail')}
            >
              <option value="">Ja (moje konto)</option>
              {people.map((p) => (
                <option key={p.email} value={p.email}>
                  {p.label}
                </option>
              ))}
            </Select>
          ) : null}

          <Input
            label="Miejsce"
            required
            autoComplete="off"
            error={errors.miejsce?.message}
            {...register('miejsce')}
          />
          <div className={styles.dates}>
            <Input
              label="Rozpoczęcie"
              type="datetime-local"
              required
              error={errors.dataRozpoczecia?.message}
              {...register('dataRozpoczecia')}
            />
            <Input
              label="Zakończenie"
              type="datetime-local"
              required
              min={start || undefined}
              error={errors.dataZakonczenia?.message}
              {...register('dataZakonczenia')}
            />
          </div>
          <Textarea
            label="Uwagi"
            hint={`${notesLength}/${MAX_NOTES_LENGTH} znaków`}
            error={errors.uwagi?.message}
            {...register('uwagi')}
          />
        </form>
      </Dialog>

      {confirmDiscard ? (
        <ConfirmDialog
          title="Odrzucić zmiany?"
          description="Wprowadzone dane nie zostały zapisane i zostaną utracone."
          confirmLabel="Odrzuć zmiany"
          cancelLabel="Wróć do formularza"
          tone="danger"
          onConfirm={onClose}
          onCancel={() => {
            setConfirmDiscard(false);
          }}
        />
      ) : null}
    </>
  );
}
