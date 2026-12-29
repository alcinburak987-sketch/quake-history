import { expect, it } from 'vitest';
import { makeFormat } from './format.js';
import { turkeyYear } from './time.js';

it('the evening of 31 December UTC is already the next year in Türkiye', () => {
  expect(turkeyYear(new Date('2020-12-31T20:59Z'))).toBe(2020);
  expect(turkeyYear(new Date('2020-12-31T21:00Z'))).toBe(2021);
});

it('dates are written in Türkiye time', () => {
  const date = new Date('2020-12-31T22:30Z');
  expect(makeFormat('tr').long(date)).toBe('1 Ocak 2021');
  expect(makeFormat('en').clock(date)).toBe('01:30');
});
