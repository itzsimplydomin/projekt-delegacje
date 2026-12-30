/** Opcja wyboru pracownika (dla administratora). Dostarczana z zewnątrz, bo features nie importują się nawzajem. */
export interface PersonOption {
  email: string;
  label: string;
}
