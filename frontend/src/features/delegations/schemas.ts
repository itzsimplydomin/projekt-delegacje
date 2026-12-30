import { z } from 'zod';

import { fromApiDateTime, type WallClock } from '@/shared/lib/wallClock';

/** Daty z API sprowadzamy do "czasu ściennego" (patrz shared/lib/wallClock.ts). */
const wallClockSchema = z.string().transform((raw, ctx): WallClock => {
  try {
    return fromApiDateTime(raw);
  } catch {
    ctx.addIssue({ code: 'custom', message: 'Niepoprawna data' });
    return z.NEVER;
  }
});

/** Kontrakt: DelegacjaResponse z backendu (pola po polsku, tak jak w API). */
export const delegacjaSchema = z.object({
  id: z.string().min(1),
  userEmail: z.string(),
  pracownikImie: z.string(),
  pracownikNazwisko: z.string(),
  miejsce: z.string(),
  dataRozpoczecia: wallClockSchema,
  dataZakonczenia: wallClockSchema,
  uwagi: z
    .string()
    .nullish()
    .transform((value) => value ?? ''),
});

export const delegacjeSchema = z.array(delegacjaSchema);

export type Delegacja = z.output<typeof delegacjaSchema>;

/** Odpowiedzi mutacji: `{ success: true, id? }`. */
export const mutationResultSchema = z.looseObject({
  success: z.boolean().optional(),
  id: z.string().optional(),
});
