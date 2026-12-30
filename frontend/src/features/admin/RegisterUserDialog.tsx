import { zodResolver } from '@hookform/resolvers/zod';
import { UserPlus } from 'lucide-react';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { applyApiErrors } from '@/shared/lib/forms';
import { newPasswordSchema, PASSWORD_HINT } from '@/shared/lib/passwordPolicy';
import { Alert } from '@/shared/ui/Alert/Alert';
import { Button } from '@/shared/ui/Button/Button';
import { Dialog } from '@/shared/ui/Dialog/Dialog';
import { Input, PasswordInput } from '@/shared/ui/Field/Input';
import { Select } from '@/shared/ui/Field/Select';
import { useToast } from '@/shared/ui/Toast/ToastProvider';

import styles from './Admin.module.css';
import { useRegisterUser } from './api';
import { ROLE_LABELS, ROLES } from './schemas';

const schema = z.object({
  imie: z.string().trim().min(1, 'Podaj imię.').max(100, 'Maksymalnie 100 znaków.'),
  nazwisko: z.string().trim().min(1, 'Podaj nazwisko.').max(100, 'Maksymalnie 100 znaków.'),
  email: z.email('Podaj poprawny adres email.'),
  password: newPasswordSchema,
  rola: z.enum(ROLES),
});
type FormValues = z.infer<typeof schema>;

export function RegisterUserDialog({ onClose }: { onClose: () => void }) {
  const formId = useId();
  const { notify } = useToast();
  const register_ = useRegisterUser();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { imie: '', nazwisko: '', email: '', password: '', rola: 'User' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await register_.mutateAsync(values);
      notify('success', `Utworzono konto: ${values.email}.`);
      onClose();
    } catch (error) {
      setFormError(
        applyApiErrors(error, setError, ['imie', 'nazwisko', 'email', 'password', 'rola']),
      );
    }
  });

  return (
    <Dialog
      title="Nowy użytkownik"
      onClose={onClose}
      dismissible={!register_.isPending}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={register_.isPending}>
            Anuluj
          </Button>
          <Button type="submit" form={formId} icon={<UserPlus />} loading={register_.isPending}>
            Utwórz konto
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
        <div className={styles.pair}>
          <Input
            label="Imię"
            required
            autoComplete="off"
            error={errors.imie?.message}
            {...register('imie')}
          />
          <Input
            label="Nazwisko"
            required
            autoComplete="off"
            error={errors.nazwisko?.message}
            {...register('nazwisko')}
          />
        </div>
        <Input
          label="Adres email"
          type="email"
          inputMode="email"
          required
          autoComplete="off"
          error={errors.email?.message}
          {...register('email')}
        />
        <Select label="Rola" required error={errors.rola?.message} {...register('rola')}>
          {ROLES.map((role) => (
            <option key={role} value={role}>
              {ROLE_LABELS[role]}
            </option>
          ))}
        </Select>
        <PasswordInput
          label="Hasło początkowe"
          required
          autoComplete="new-password"
          hint={PASSWORD_HINT}
          error={errors.password?.message}
          {...register('password')}
        />
      </form>
    </Dialog>
  );
}
