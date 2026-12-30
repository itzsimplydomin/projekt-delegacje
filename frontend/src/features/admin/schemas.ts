import { z } from 'zod';

export const ROLES = ['Admin', 'User'] as const;
export type UserRole = (typeof ROLES)[number];

export const ROLE_LABELS: Record<UserRole, string> = { Admin: 'Administrator', User: 'Użytkownik' };

export const userSchema = z.object({
  email: z.string(),
  imie: z.string(),
  nazwisko: z.string(),
  // Rola z serwera może być spoza znanego zbioru — wtedy traktujemy jak zwykłego użytkownika.
  rola: z.string().transform((role): UserRole => (role === 'Admin' ? 'Admin' : 'User')),
});

export const usersSchema = z.array(userSchema);
export type AdminUser = z.output<typeof userSchema>;

export const resultSchema = z.looseObject({
  success: z.boolean().optional(),
  message: z.string().optional(),
});
