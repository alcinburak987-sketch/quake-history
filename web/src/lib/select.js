// Answers "which earthquakes are within this distance?". All numbers on the page come from here.
import { distanceKm } from './geo.js';

export const COUNT_FROM_YEAR = 1973;
export const COUNT_FROM_MAG = 4.5;
export const OUTSIDE_FROM_MAG = 6;       // shown on the map as empty circles
export const BEYOND_FROM_MAG = 6.5;      // "a strong earthquake beyond the line"
export const BEYOND_REACH_KM = 100;

const byStrength = (a, b) => b.mag - a.mag || b.date - a.date;

export const withDistance = (quakes, province) => quakes.map(
  (q) => ({ ...q, km: distanceKm(province.lat, province.lon, q.lat, q.lon) }),
);

export const eventsInRange = (all, km) => all.filter((q) => q.km <= km);

export const strongestEvents = (events, count = 5) => [...events].sort(byStrength).slice(0, count);

// One entry per year from 1973 to the last year, also for years with nothing.
export function countPerYear(events, lastYear) {
  const years = [];
  for (let year = COUNT_FROM_YEAR; year <= lastYear; year += 1) years.push({ year, n: 0 });
  events
    .filter((q) => q.year >= COUNT_FROM_YEAR && q.mag >= COUNT_FROM_MAG)
    .forEach((q) => { years[q.year - COUNT_FROM_YEAR].n += 1; });
  return years;
}

// The strongest earthquake just outside the circle, at most 100 km further.
export function strongestOutside(all, km) {
  return all
    .filter((q) => q.km > km && q.km <= km + BEYOND_REACH_KM && q.mag >= BEYOND_FROM_MAG)
    .sort(byStrength)[0] ?? null;
}

export function selectQuakes(quakes, province, km) {
  const all = withDistance(quakes, province);
  const near = eventsInRange(all, km);
  const lastYear = quakes[quakes.length - 1].year;
  const years = countPerYear(near, lastYear);
  return {
    all,
    near,                                   // in time order, like the file
    strongest: strongestEvents(near),
    years,
    countedTotal: years.reduce((sum, y) => sum + y.n, 0),
    beyond: strongestOutside(all, km),
    outside: all.filter((q) => q.km > km && q.mag >= OUTSIDE_FROM_MAG),
    lastYear,
  };
}

const value = { date: (q) => q.date, mag: (q) => q.mag, km: (q) => q.km, depth: (q) => q.depth };

// Unknown depths stay at the end in both directions.
export function sortEvents(events, { by, down }) {
  const get = value[by];
  return [...events].sort((a, b) => {
    const x = get(a);
    const y = get(b);
    if (x === null || y === null) return (x === null) - (y === null) || b.date - a.date;
    return (x - y) * (down ? -1 : 1) || b.date - a.date;
  });
}
