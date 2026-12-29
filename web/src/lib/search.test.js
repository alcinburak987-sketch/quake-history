import { expect, it } from 'vitest';
import { plain, searchProvinces } from './search.js';

it('plain removes Turkish letters', () => {
  expect(plain('DÜZCE')).toBe('duzce');
  expect(plain('Iğdır')).toBe('igdir');
  expect(plain('İzmir')).toBe('izmir');
  expect(plain('Şanlıurfa')).toBe('sanliurfa');
});

it('searchProvinces puts names starting with the letters first', () => {
  const list = ['Aydın', 'Düzce', 'Diyarbakır'].map((name) => ({ name, key: plain(name) }));
  expect(searchProvinces(list, 'd').map((p) => p.name)).toEqual(['Düzce', 'Diyarbakır', 'Aydın']);
  expect(searchProvinces(list, 'duz').map((p) => p.name)).toEqual(['Düzce']);
  expect(searchProvinces(list, 'xyz')).toEqual([]);
});
