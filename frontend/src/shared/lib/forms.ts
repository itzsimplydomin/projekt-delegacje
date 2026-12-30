import { type FieldValues, type Path, type UseFormSetError } from 'react-hook-form';

import { isApiError } from '@/shared/api/errors';

/**
 * Przenosi błędy walidacji z backendu na pola formularza (dopasowanie bez rozróżniania wielkości liter).
 * Zwraca komunikat ogólny, jeśli nie wszystkie błędy dało się przypisać do pola.
 */
export function applyApiErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
): string | null {
  if (!isApiError(error)) return 'Wystąpił nieoczekiwany błąd. Spróbuj ponownie.';

  let unmapped = Object.keys(error.fieldErrors).length === 0;
  for (const [key, message] of Object.entries(error.fieldErrors)) {
    const field = fields.find((f) => f.toLowerCase() === key.toLowerCase());
    if (field) setError(field, { type: 'server', message });
    else unmapped = true;
  }
  return unmapped ? error.userMessage : null;
}
