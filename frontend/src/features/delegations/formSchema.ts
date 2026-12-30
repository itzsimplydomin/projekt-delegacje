import { z } from 'zod';

const WALL_CLOCK = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

export const MAX_PLACE_LENGTH = 200;
export const MAX_NOTES_LENGTH = 1000;

/**
 * Backend sprawdza zakres dat tylko przy tworzeniu (PUT go nie waliduje), więc reguła musi być po stronie formularza
 * w obu przypadkach. Równe daty są dozwolone (backend odrzuca dopiero start > koniec).
 */
export const delegationFormSchema = z
  .object({
    miejsce: z
      .string()
      .trim()
      .min(1, 'Podaj miejsce delegacji.')
      .max(MAX_PLACE_LENGTH, `Maksymalnie ${MAX_PLACE_LENGTH} znaków.`),
    dataRozpoczecia: z.string().regex(WALL_CLOCK, 'Podaj datę i godzinę rozpoczęcia.'),
    dataZakonczenia: z.string().regex(WALL_CLOCK, 'Podaj datę i godzinę zakończenia.'),
    uwagi: z.string().max(MAX_NOTES_LENGTH, `Maksymalnie ${MAX_NOTES_LENGTH} znaków.`),
    /** Pusty = delegacja dla siebie. */
    userEmail: z.string(),
  })
  .refine(
    (v) =>
      !WALL_CLOCK.test(v.dataRozpoczecia) ||
      !WALL_CLOCK.test(v.dataZakonczenia) ||
      v.dataZakonczenia >= v.dataRozpoczecia,
    {
      path: ['dataZakonczenia'],
      error: 'Data zakończenia nie może być wcześniejsza niż rozpoczęcia.',
    },
  );

export type DelegationFormValues = z.infer<typeof delegationFormSchema>;
