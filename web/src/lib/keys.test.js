import { expect, it } from 'vitest';
import { isShortcut } from './keys.js';

it('leaves Alt, Ctrl and Cmd combinations to the browser', () => {
  const none = { altKey: false, ctrlKey: false, metaKey: false };
  expect(isShortcut(none)).toBe(false);
  expect(isShortcut({ ...none, altKey: true })).toBe(true);
  expect(isShortcut({ ...none, ctrlKey: true })).toBe(true);
  expect(isShortcut({ ...none, metaKey: true })).toBe(true);
});
