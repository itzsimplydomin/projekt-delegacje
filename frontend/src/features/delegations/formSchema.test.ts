import { describe, expect, it } from 'vitest';

import { delegationFormSchema, type DelegationFormValues } from './formSchema';

const valid: DelegationFormValues = {
  miejsce: 'Gdańsk',
  dataRozpoczecia: '2026-12-01T08:00',
  dataZakonczenia: '2026-12-03T18:00',
  uwagi: '',
  userEmail: '',
};

const errorsFor = (over: Partial<DelegationFormValues>) => {
  const result = delegationFormSchema.safeParse({ ...valid, ...over });
  return result.success
    ? {}
    : Object.fromEntries(result.error.issues.map((i) => [i.path.join('.'), i.message]));
};

describe('delegationFormSchema', () => {
  it('akceptuje poprawne dane, także równe daty', () => {
    expect(delegationFormSchema.safeParse(valid).success).toBe(true);
    expect(errorsFor({ dataZakonczenia: valid.dataRozpoczecia })).toEqual({});
  });

  it('wymaga niepustego miejsca (po przycięciu spacji)', () => {
    expect(errorsFor({ miejsce: '   ' })).toHaveProperty('miejsce', 'Podaj miejsce delegacji.');
  });

  it('odrzuca zakończenie przed rozpoczęciem (reguła, której backend nie sprawdza w PUT)', () => {
    expect(errorsFor({ dataZakonczenia: '2026-11-30T08:00' })).toHaveProperty(
      'dataZakonczenia',
      'Data zakończenia nie może być wcześniejsza niż rozpoczęcia.',
    );
  });

  it('wymaga daty w formacie datetime-local', () => {
    expect(errorsFor({ dataRozpoczecia: '' })).toHaveProperty('dataRozpoczecia');
  });

  it('ogranicza długość pól', () => {
    expect(errorsFor({ miejsce: 'a'.repeat(201) })).toHaveProperty('miejsce');
    expect(errorsFor({ uwagi: 'a'.repeat(1001) })).toHaveProperty('uwagi');
  });
});
