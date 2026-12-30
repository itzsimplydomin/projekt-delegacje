import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { requestJson } from '@/shared/api/http';

import { resultSchema, usersSchema, type UserRole } from './schemas';

export const adminKeys = { users: ['admin', 'users'] as const };

export function useUsers(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: adminKeys.users,
    queryFn: ({ signal }) => requestJson('/api/admin/users', usersSchema, { signal }),
    enabled: options.enabled ?? true,
  });
}

export interface RegisterInput {
  imie: string;
  nazwisko: string;
  email: string;
  password: string;
  rola: UserRole;
}

export function useRegisterUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: RegisterInput) =>
      requestJson('/api/admin/register', resultSchema, { method: 'POST', body: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminKeys.users }),
  });
}

export function useResetPassword(email: string) {
  return useMutation({
    mutationFn: (newPassword: string) =>
      requestJson(`/api/admin/users/${encodeURIComponent(email)}/reset-password`, resultSchema, {
        method: 'POST',
        body: { newPassword },
      }),
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (email: string) =>
      requestJson(`/api/admin/users/${encodeURIComponent(email)}`, resultSchema, {
        method: 'DELETE',
      }),
    // usunięcie użytkownika usuwa też jego delegacje (po stronie backendu)
    onSuccess: () => queryClient.invalidateQueries(),
  });
}
