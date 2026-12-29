// Distances and directions on the Earth, treated as a sphere.
export const EARTH_KM = 6371;
const RAD = Math.PI / 180;

// Great-circle (haversine) distance in km.
export function distanceKm(lat1, lon1, lat2, lon2) {
  const a = Math.sin(((lat2 - lat1) * RAD) / 2) ** 2
    + Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin(((lon2 - lon1) * RAD) / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.sqrt(a));
}

// Direction from point 1 to point 2: 0 = north, 1 = north-east ... 7 = north-west.
export function compass(lat1, lon1, lat2, lon2) {
  const y = Math.sin((lon2 - lon1) * RAD) * Math.cos(lat2 * RAD);
  const x = Math.cos(lat1 * RAD) * Math.sin(lat2 * RAD)
    - Math.sin(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.cos((lon2 - lon1) * RAD);
  return Math.round((Math.atan2(y, x) / RAD + 360) / 45) % 8;
}

// Points [lat, lon] at one distance from the centre, so the drawn circle and the counted distance agree.
export function circlePoints(lat, lon, km, count = 180) {
  const d = km / EARTH_KM;
  return Array.from({ length: count }, (_, i) => {
    const bearing = (i * 360 / count) * RAD;
    const la = Math.asin(Math.sin(lat * RAD) * Math.cos(d) + Math.cos(lat * RAD) * Math.sin(d) * Math.cos(bearing));
    const lo = lon * RAD + Math.atan2(
      Math.sin(bearing) * Math.sin(d) * Math.cos(lat * RAD),
      Math.cos(d) - Math.sin(lat * RAD) * Math.sin(la),
    );
    return [la / RAD, lo / RAD];
  });
}

// Is the point inside a GeoJSON Polygon or MultiPolygon? A ray to the east crosses
// the border an odd number of times when the point is inside.
export function isInShape(shape, lat, lon) {
  const polygons = shape.type === 'Polygon' ? [shape.coordinates] : shape.coordinates;
  return polygons.some((rings) => {
    let inside = false;
    rings.forEach((ring) => {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
        const [x1, y1] = ring[i];
        const [x2, y2] = ring[j];
        if ((y1 > lat) !== (y2 > lat) && lon < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1) inside = !inside;
      }
    });
    return inside;
  });
}
