// Turns the two data files (see docs/data-format.md) into the objects the page uses.
import { plain } from './search.js';
import { turkeyYear } from './time.js';

export function readQuakes(file) {
  return file.rows.map(([time, lat, lon, mag, depth], id) => {
    const date = new Date(time);
    return { id, date, year: turkeyYear(date), lat, lon, mag, depth };
  });
}

export function readProvinces(file) {
  return file.features
    .map(({ properties: { name, lat, lon }, geometry }) => ({ name, key: plain(name), lat, lon, shape: geometry }))
    .sort((a, b) => a.name.localeCompare(b.name, 'tr'));
}

async function readJson(path) {
  const answer = await fetch(path);
  if (!answer.ok) throw new Error(`${path}: ${answer.status}`);
  return answer.json();
}

export async function loadData() {
  const [quakeFile, provinceFile] = await Promise.all([
    readJson('data/quakes.json'), readJson('data/provinces.geojson'),
  ]);
  const quakes = readQuakes(quakeFile);
  if (!quakes.length) throw new Error('data/quakes.json has no rows');
  return { quakes, provinces: readProvinces(provinceFile) };
}
