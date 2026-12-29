import { describe, expect, it } from 'vitest';
import { distanceKm } from './geo.js';
import {
  countPerYear, eventsInRange, selectQuakes, sortEvents, strongestEvents, strongestOutside, withDistance,
} from './select.js';

const quake = (id, extra) => ({
  id, date: new Date(Date.UTC(2000, 0, id + 1)), year: 2000, mag: 5, km: 10, depth: 10, ...extra,
});

describe('events in range', () => {
  const province = { lat: 40, lon: 31 };
  it('includes an event exactly at the distance, not one just beyond it', () => {
    const all = withDistance([{ lat: 40.5, lon: 31 }], province);
    const km = distanceKm(40, 31, 40.5, 31);
    expect(eventsInRange(all, km)).toHaveLength(1);
    expect(eventsInRange(all, km - 1e-9)).toHaveLength(0);
  });
});

it('strongestEvents sorts by magnitude, newest first when equal', () => {
  const list = [quake(0, { mag: 6 }), quake(1, { mag: 7 }), quake(2, { mag: 7 })];
  expect(strongestEvents(list, 2).map((q) => q.id)).toEqual([2, 1]);
});

describe('countPerYear', () => {
  it('counts from 1973 and from exactly magnitude 4.5', () => {
    const list = [
      quake(0, { year: 1972, mag: 7 }),
      quake(1, { year: 1973, mag: 4.5 }),
      quake(2, { year: 1973, mag: 4.4 }),
    ];
    expect(countPerYear(list, 1975)).toEqual([{ year: 1973, n: 1 }, { year: 1974, n: 0 }, { year: 1975, n: 0 }]);
  });
});

describe('strongestOutside', () => {
  it('takes the strongest one, not the nearest', () => {
    const list = [quake(0, { km: 180, mag: 7.6 }), quake(1, { km: 120, mag: 6.5 })];
    expect(strongestOutside(list, 100).id).toBe(0);
  });
  it('ignores events inside, weaker than 6.5 or more than 100 km further', () => {
    const list = [quake(0, { km: 100, mag: 7 }), quake(1, { km: 120, mag: 6.4 }), quake(2, { km: 201, mag: 7 })];
    expect(strongestOutside(list, 100)).toBeNull();
    expect(strongestOutside([quake(3, { km: 200, mag: 6.5 })], 100).id).toBe(3);
  });
});

it('selectQuakes puts the numbers together', () => {
  const rows = [
    { id: 0, date: new Date('1999-08-17T00:00Z'), year: 1999, lat: 40, lon: 31, mag: 7.6, depth: 10 },
    { id: 1, date: new Date('2001-01-01T00:00Z'), year: 2001, lat: 42, lon: 31, mag: 6.2, depth: null },
  ];
  const result = selectQuakes(rows, { lat: 40, lon: 31 }, 100);
  expect(result.near.map((q) => q.id)).toEqual([0]);
  expect(result.outside.map((q) => q.id)).toEqual([1]);
  expect(result.countedTotal).toBe(1);
  expect(result.lastYear).toBe(2001);
  expect(result.years.at(-1)).toEqual({ year: 2001, n: 0 });
});

it('sortEvents keeps unknown depths at the end in both directions', () => {
  const list = [quake(0, { depth: null }), quake(1, { depth: 30 }), quake(2, { depth: 5 })];
  expect(sortEvents(list, { by: 'depth', down: false }).map((q) => q.id)).toEqual([2, 1, 0]);
  expect(sortEvents(list, { by: 'depth', down: true }).map((q) => q.id)).toEqual([1, 2, 0]);
});
