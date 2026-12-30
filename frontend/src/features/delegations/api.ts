import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { requestBlob, requestJson } from '@/shared/api/http';
import { saveBlob } from '@/shared/lib/download';
import { toApiDateTime, type WallClock } from '@/shared/lib/wallClock';

import { delegacjeSchema, mutationResultSchema } from './schemas';

export const delegationKeys = {
  all: ['delegacje'] as const,
  list: () => [...delegationKeys.all, 'list'] as const,
};

/**
 * GET /api/delegacje: Admin dostaje wszystkie delegacje, User tylko własne (filtruje backend).
 * Celowo NIE używamy GET /api/delegacje/{id} (zwraca surowy model bez `id` i nie sprawdza właściciela)
 * ani GET /api/admin/users/{email}/delegacje (porównuje email małymi literami z zapisanym oryginałem).
 * Widok szczegółów/edycji i filtr po pracowniku budujemy z danych listy.
 */
export function useDelegations() {
  return useQuery({
    queryKey: delegationKeys.list(),
    queryFn: ({ signal }) => requestJson('/api/delegacje', delegacjeSchema, { signal }),
  });
}

export interface DelegationInput {
  miejsce: string;
  dataRozpoczecia: WallClock;
  dataZakonczenia: WallClock;
  uwagi: string;
  /** Tylko administrator: utworzenie delegacji w imieniu innego użytkownika. */
  userEmail?: string;
}

function toBody(input: DelegationInput) {
  return {
    miejsce: input.miejsce,
    dataRozpoczecia: toApiDateTime(input.dataRozpoczecia),
    dataZakonczenia: toApiDateTime(input.dataZakonczenia),
    uwagi: input.uwagi,
    ...(input.userEmail ? { userEmail: input.userEmail } : {}),
  };
}

export function useCreateDelegation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: DelegationInput) =>
      requestJson('/api/delegacje', mutationResultSchema, { method: 'POST', body: toBody(input) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: delegationKeys.all }),
  });
}

export function useUpdateDelegation(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: DelegationInput) =>
      requestJson(`/api/delegacje/${encodeURIComponent(id)}`, mutationResultSchema, {
        method: 'PUT',
        // Właściciela zmienić się nie da (PUT go nie obsługuje), więc nie wysyłamy userEmail.
        body: toBody({ ...input, userEmail: '' }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: delegationKeys.all }),
  });
}

export function useDeleteDelegation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      requestJson(`/api/delegacje/${encodeURIComponent(id)}`, mutationResultSchema, {
        method: 'DELETE',
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: delegationKeys.all }),
  });
}

export function useDelegationPdf() {
  return useMutation({
    mutationFn: async (id: string) => {
      const blob = await requestBlob(`/api/delegacje/${encodeURIComponent(id)}/pdf`, {
        method: 'POST',
      });
      saveBlob(blob, `delegacja-${id}.pdf`);
    },
  });
}

export interface MonthlyReportInput {
  year: number;
  month: number;
  /** Tylko administrator; pusty = wszyscy pracownicy. */
  userEmail?: string;
}

/** Backend filtruje po miesiącu DATY ZAKOŃCZENIA i zwraca 404 "Brak delegacji", gdy nic nie znajdzie. */
export function useMonthlyPdf() {
  return useMutation({
    mutationFn: async ({ year, month, userEmail }: MonthlyReportInput) => {
      const blob = await requestBlob('/api/delegacje/monthly-pdf', {
        method: 'POST',
        query: { year, month, ...(userEmail ? { userEmail } : {}) },
      });
      saveBlob(blob, `delegacje-${year}-${String(month).padStart(2, '0')}.pdf`);
    },
  });
}
