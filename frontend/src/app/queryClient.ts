import { createQueryClient } from '@/shared/api/queryClient';

/** Jedna instancja na aplikację; czyszczona przy zakończeniu sesji (patrz wiring.ts). */
export const queryClient = createQueryClient();
