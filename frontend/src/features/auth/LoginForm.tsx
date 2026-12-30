import { zodResolver } from '@hookform/resolvers/zod';
import { LogIn } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { isApiError } from '@/shared/api/errors';
import { Alert } from '@/shared/ui/Alert/Alert';
import { Button } from '@/shared/ui/Button/Button';
import { Input, PasswordInput } from '@/shared/ui/Field/Input';

import { useLogin } from './api';
import styles from './AuthForm.module.css';
import { useAuth } from './AuthProvider';

const schema = z.object({
  email: z.email('Podaj poprawny adres email.'),
  // Przy logowaniu nie narzucamy polityki haseł (konta mogą mieć starsze hasła) — tylko niepuste.
  password: z.string().min(1, 'Podaj hasło.'),
});
type FormValues = z.infer<typeof schema>;

export function LoginForm() {
  const { signIn, endReason } = useAuth();
  const login = useLogin();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const { token } = await login.mutateAsync(values);
      if (!signIn(token)) {
        setFormError('Otrzymano nieprawidłową odpowiedź logowania. Spróbuj ponownie.');
        return;
      }
    } catch (error) {
      setFormError(
        isApiError(error) && error.kind === 'unauthorized'
          ? 'Błędny email lub hasło.'
          : isApiError(error)
            ? error.userMessage
            : 'Nie udało się zalogować. Spróbuj ponownie.',
      );
    }
  });

  return (
    <form onSubmit={(event) => void onSubmit(event)} noValidate className={styles.form}>
      {endReason === 'expired' && !formError ? (
        <Alert tone="warning" title="Sesja wygasła">
          Zaloguj się ponownie, aby kontynuować.
        </Alert>
      ) : null}
      {formError ? <Alert tone="error" title={formError} /> : null}

      <Input
        label="Adres email"
        type="email"
        autoComplete="username"
        inputMode="email"
        required
        error={errors.email?.message}
        {...register('email')}
      />
      <PasswordInput
        label="Hasło"
        autoComplete="current-password"
        required
        error={errors.password?.message}
        {...register('password')}
      />
      <Button type="submit" icon={<LogIn />} loading={login.isPending} fullWidth>
        Zaloguj się
      </Button>
    </form>
  );
}
