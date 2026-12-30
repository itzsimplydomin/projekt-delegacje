import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound } from 'lucide-react';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { applyApiErrors } from '@/shared/lib/forms';
import { newPasswordSchema, PASSWORD_HINT } from '@/shared/lib/passwordPolicy';
import { Alert } from '@/shared/ui/Alert/Alert';
import { Button } from '@/shared/ui/Button/Button';
import { Dialog } from '@/shared/ui/Dialog/Dialog';
import { PasswordInput } from '@/shared/ui/Field/Input';
import { useToast } from '@/shared/ui/Toast/ToastProvider';

import styles from './Admin.module.css';
import { useResetPassword } from './api';

const schema = z.object({ newPassword: newPasswordSchema });
type FormValues = z.infer<typeof schema>;

export function ResetPasswordDialog({ email, onClose }: { email: string; onClose: () => void }) {
  const formId = useId();
  const { notify } = useToast();
  const reset = useResetPassword(email);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { newPassword: '' } });

  const onSubmit = handleSubmit(async ({ newPassword }) => {
    setFormError(null);
    try {
      await reset.mutateAsync(newPassword);
      notify('success', `Zresetowano hasło użytkownika ${email}.`);
      onClose();
    } catch (error) {
      setFormError(applyApiErrors(error, setError, ['newPassword']));
    }
  });

  return (
    <Dialog
      title="Reset hasła"
      description={`Ustaw nowe hasło dla konta ${email}.`}
      onClose={onClose}
      dismissible={!reset.isPending}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={reset.isPending}>
            Anuluj
          </Button>
          <Button type="submit" form={formId} icon={<KeyRound />} loading={reset.isPending}>
            Zresetuj hasło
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
        <PasswordInput
          label="Nowe hasło"
          required
          autoComplete="new-password"
          hint={PASSWORD_HINT}
          error={errors.newPassword?.message}
          {...register('newPassword')}
        />
      </form>
    </Dialog>
  );
}
