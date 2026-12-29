import { describe, expect, it } from 'vitest';
import { circlePoints, compass, distanceKm, isInShape } from './geo.js';

describe('distanceKm', () => {
  it('is zero for the same point', () => {
    expect(distanceKm(40, 31, 40, 31)).toBe(0);
  });
  it('uses a radius of 6371 km: one degree of latitude is 111.19 km', () => {
    expect(distanceKm(40, 31, 41, 31)).toBeCloseTo((6371 * Math.PI) / 180, 6);
  });
  it('makes a degree of longitude shorter away from the equator', () => {
    expect(distanceKm(60, 0, 60, 1)).toBeCloseTo(55.6, 1);
  });
});

it('compass gives the eight directions', () => {
  expect(compass(40, 31, 41, 31)).toBe(0);
  expect(compass(40, 31, 40, 32)).toBe(2);
  expect(compass(40, 31, 39, 31)).toBe(4);
  expect(compass(40, 31, 40, 30)).toBe(6);
});

it('circlePoints are all at the asked distance', () => {
  circlePoints(40, 31, 100, 12).forEach(([lat, lon]) => {
    expect(distanceKm(40, 31, lat, lon)).toBeCloseTo(100, 6);
  });
});

describe('isInShape', () => {
  const square = [[0, 0], [2, 0], [2, 2], [0, 2], [0, 0]];
  const hole = [[0.5, 0.5], [1.5, 0.5], [1.5, 1.5], [0.5, 1.5], [0.5, 0.5]];
  it('knows inside, outside and holes', () => {
    const shape = { type: 'Polygon', coordinates: [square, hole] };
    expect(isInShape(shape, 0.2, 0.2)).toBe(true);
    expect(isInShape(shape, 1, 1)).toBe(false);
    expect(isInShape(shape, 3, 1)).toBe(false);
  });
  it('accepts a MultiPolygon', () => {
    expect(isInShape({ type: 'MultiPolygon', coordinates: [[square]] }, 1, 1)).toBe(true);
  });
});
