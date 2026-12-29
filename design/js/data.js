// Loads the two data files and answers "which earthquakes are within this distance?".
const RAD = Math.PI / 180;
const EARTH_KM = 6371.0088;

export const COUNT_FROM_YEAR = 1973;
export const COUNT_FROM_MAG = 4.5;

// Great-circle (haversine) distance in km.
export function distanceKm(lat1, lon1, lat2, lon2) {
  const a = Math.sin(((lat2 - lat1) * RAD) / 2) ** 2
    + Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin(((lon2 - lon1) * RAD) / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.sqrt(a));
}

// 0 = north, 1 = north-east ... 7 = north-west.
export function compass(lat1, lon1, lat2, lon2) {
  const y = Math.sin((lon2 - lon1) * RAD) * Math.cos(lat2 * RAD);
  const x = Math.cos(lat1 * RAD) * Math.sin(lat2 * RAD)
    - Math.sin(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.cos((lon2 - lon1) * RAD);
  return Math.round((Math.atan2(y, x) / RAD + 360) / 45) % 8;
}

// "Düzce", "duzce" and "DÜZCE" all become "duzce".
export function plain(name) {
  return name.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

const localYear = new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Europe/Istanbul' });

async function readJson(path) {
  const answer = await fetch(path);
  if (!answer.ok) throw new Error(`${path}: ${answer.status}`);
  return answer.json();
}

export async function load() {
  const [quakeFile, provinceFile] = await Promise.all([
    readJson('data/quakes.json'), readJson('data/provinces.geojson'),
  ]);
  const quakes = quakeFile.rows.map(([time, lat, lon, mag, depth], id) => {
    const date = new Date(time);
    // Years follow Türkiye time, like the dates on the page.
    return { id, date, year: Number(localYear.format(date)), lat, lon, mag, depth };
  });
  const provinces = provinceFile.features
    .map((f) => ({ name: f.properties.name, key: plain(f.properties.name), lat: f.properties.lat, lon: f.properties.lon, shape: f.geometry }))
    .sort((a, b) => a.name.localeCompare(b.name, 'tr'));
  return { quakes, provinces };
}

// All numbers on the page come from this one result.
export function select(quakes, province, km) {
  const all = quakes.map((q) => ({ ...q, km: distanceKm(province.lat, province.lon, q.lat, q.lon) }));
  const near = all.filter((q) => q.km <= km);
  const byMag = (a, b) => b.mag - a.mag || b.date - a.date;
  const strongest = [...near].sort(byMag).slice(0, 5);
  const counted = near.filter((q) => q.year >= COUNT_FROM_YEAR && q.mag >= COUNT_FROM_MAG);
  const lastYear = quakes[quakes.length - 1].year;
  const years = [];
  for (let y = COUNT_FROM_YEAR; y <= lastYear; y += 1) years.push({ year: y, n: 0 });
  counted.forEach((q) => { years[q.year - COUNT_FROM_YEAR].n += 1; });
  // The strong earthquake a reader could miss: just beyond the line, up to 100 km further.
  const beyond = all.filter((q) => q.km > km && q.km <= km + 100 && q.mag >= 6.5).sort(byMag)[0] || null;
  const outside = all.filter((q) => q.km > km && q.mag >= 6);
  return { all, near, strongest, years, countedTotal: counted.length, beyond, outside, lastYear };
}
