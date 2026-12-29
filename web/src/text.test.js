import { expect, it } from 'vitest';
import { TEXT } from './text.js';

it('both languages have the same keys and kinds', () => {
  const shape = (texts) => Object.entries(texts).map(([key, v]) => `${key}:${typeof v}`).sort();
  expect(shape(TEXT.en)).toEqual(shape(TEXT.tr));
  expect(TEXT.en.dirs).toHaveLength(TEXT.tr.dirs.length);
});
