import { expect, it } from 'vitest';
import { readAddress, writeAddress } from './address.js';

it('reads the choices', () => {
  expect(readAddress('?il=Sinop&km=200&dil=en')).toEqual({ il: 'sinop', km: 200, lang: 'en' });
});
it('falls back to the defaults for wrong or missing values', () => {
  expect(readAddress('?km=75&dil=de')).toEqual({ il: 'duzce', km: 100, lang: 'tr' });
  expect(readAddress('')).toEqual({ il: 'duzce', km: 100, lang: 'tr' });
});
it('writes an address that reads back the same', () => {
  const choices = { il: 'kahramanmaras', km: 50, lang: 'en' };
  expect(readAddress(writeAddress(choices))).toEqual(choices);
  expect(writeAddress({ ...choices, lang: 'tr' })).toBe('?il=kahramanmaras&km=50');
});
