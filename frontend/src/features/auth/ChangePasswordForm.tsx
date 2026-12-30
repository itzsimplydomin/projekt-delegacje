import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { applyApiErrors } from '@/shared/lib/forms';
import { newPasswordSchema, PASSWORD_HINT } from '@/shared/lib/passwordPolicy';
import { Alert } from '@/shared/ui/Alert/Alert';
import { Button } from '@/shared/ui/Button/Button';
import { PasswordInput } from '@/shared/ui/Field/Input';
import { useToast } from '@/shared/ui/Toast/ToastProvider';

import { useChangePassword } from './api';
import styles from './AuthForm.module.css';

const schema = z
  .object({
    currentPassword: z.string().min(1, 'Podaj aktualne hasło.'),
    newPassword: newPasswordSchema,
    confirmNewPassword: z.string().min(1, 'Powtórz nowe hasło.'),
  })
  .refine((v) => v.newPassword === v.confirmNewPassword, {
    path: ['confirmNewPassword'],
    error: 'Hasła nie są takie same.',
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    path: ['newPassword'],
    error: 'Nowe hasło musi różnić się od obecnego.',
  });
type FormValues = z.infer<typeof schema>;

export function ChangePasswordForm() {
  const { notify } = useToast();
  const changePassword = useChangePassword();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { currentPassword: '', newPassword: '', confirmNewPassword: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await changePassword.mutateAsync(values);
      reset();
      notify('success', 'Hasło zostało zmienione.');
    } catch (error) {
      setFormError(
        applyApiErrors(error, setError, ['currentPassword', 'newPassword', 'confirmNewPassword']),
      );
    }
  });

  return (
    <form onSubmit={(event) => void onSubmit(event)} noValidate className={styles.form}>
      {formError ? <Alert tone="error" title={formError} /> : null}
      <PasswordInput
        label="Aktualne hasło"
        autoComplete="current-password"
        required
        error={errors.currentPassword?.message}
        {...register('currentPassword')}
      />
      <PasswordInput
        label="Nowe hasło"
        autoComplete="new-password"
        hint={PASSWORD_HINT}
        required
        error={errors.newPassword?.message}
        {...register('newPassword')}
      />
      <PasswordInput
        label="Powtórz nowe hasło"
        autoComplete="new-password"
        required
        error={errors.confirmNewPassword?.message}
        {...register('confirmNewPassword')}
      />
      <Button type="submit" icon={<KeyRound />} loading={changePassword.isPending}>
        Zmień hasło
      </Button>
    </form>
  );
}
