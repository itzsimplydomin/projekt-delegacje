import { z } from 'zod';

/**
 * Lustrzane odbicie PasswordValidator z backendu (reset hasła). Backend przy zmianie hasła wymaga tylko 6 znaków,
 * a przy rejestracji nie ma polityki — front stosuje pełne reguły wszędzie (decyzja: bezpieczniej, a backend i tak przyjmie).
 */
export const newPasswordSchema = z
  .string()
  .min(8, 'Hasło musi mieć co najmniej 8 znaków.')
  .regex(/[A-Z]/, 'Hasło musi zawierać wielką literę.')
  .regex(/[a-z]/, 'Hasło musi zawierać małą literę.')
  .regex(/[0-9]/, 'Hasło musi zawierać cyfrę.')
  .regex(/[\W_]/, 'Hasło musi zawierać znak specjalny.');

export const PASSWORD_HINT = 'Min. 8 znaków, wielka i mała litera, cyfra oraz znak specjalny.';
