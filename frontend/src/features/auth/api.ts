import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';

import { requestJson } from '@/shared/api/http';

const loginResponseSchema = z.object({ token: z.string().min(1) });
const successSchema = z.looseObject({ success: z.boolean().optional() });

export interface LoginInput {
  email: string;
  password: string;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}

export function useLogin() {
  return useMutation({
    mutationFn: (input: LoginInput) =>
      // anonymous: 401 przy logowaniu to błędne dane, nie wygasła sesja
      requestJson('/api/auth/login', loginResponseSchema, {
        method: 'POST',
        body: input,
        anonymous: true,
      }),
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (input: ChangePasswordInput) =>
      requestJson('/api/auth/change-password', successSchema, { method: 'POST', body: input }),
  });
}
