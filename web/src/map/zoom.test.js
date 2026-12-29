import { describe, expect, it } from 'vitest';
import { nextZoom, wheelStep } from './zoom.js';

const full = Math.log2(1.2);

describe('wheelStep', () => {
  it('zooms one step for a mouse notch, in either direction', () => {
    expect(wheelStep(-100)).toBeCloseTo(full);
    expect(wheelStep(100)).toBeCloseTo(-full);
    expect(wheelStep(-66)).toBeCloseTo(full);
  });
  it('follows small touchpad movements and does nothing for none', () => {
    expect(wheelStep(-2)).toBeCloseTo(full / 25);
    expect(wheelStep(0)).toBeCloseTo(0);
  });
  it('converts lines to pixels', () => {
    expect(wheelStep(-3, 1)).toBeCloseTo(full);
    expect(wheelStep(-0.3, 1)).toBeCloseTo(full / 5);
  });
});

describe('nextZoom', () => {
  it('stops at the limits', () => {
    expect(nextZoom(6, 1, 5, 10)).toBe(7);
    expect(nextZoom(5.5, -1, 5, 10)).toBe(5);
    expect(nextZoom(9.5, 1, 5, 10)).toBe(10);
  });
  it('says null when nothing would change', () => {
    expect(nextZoom(5, -1, 5, 10)).toBeNull();
    expect(nextZoom(10, 1, 5, 10)).toBeNull();
    expect(nextZoom(7, 0, 5, 10)).toBeNull();
  });
});
