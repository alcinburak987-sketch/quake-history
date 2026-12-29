// The map: Leaflet draws borders, the distance circle and the earthquakes. No tiles.
// React only uses show(), pick(), zoom(), fitCircle(), fitCountry(), destroy() and the callbacks.
import L from 'leaflet';
import { circlePoints, isInShape } from '../lib/geo.js';
import { drawLabels } from './drawLabels.js';
import { attachInput } from './mapInput.js';
import { radius } from './scale.js';
import { nextZoom } from './zoom.js';

const COUNTRY = [[35.8, 25.6], [42.2, 44.9]];
const PANES = { land: 200, near: 210, lines: 220, quakes: 400, over: 450 };
const EARTH_PX = 256 / (2 * Math.PI);   // pixels per radian of longitude at zoom 0

export function createQuakeMap(box, handlers) {
  const map = L.map(box, {
    attributionControl: false,
    zoomControl: false,
    keyboard: false,            // own keys below
    scrollWheelZoom: false,     // only with Ctrl, see below
    doubleClickZoom: false,
    boxZoom: false,
    zoomSnap: 0,
    zoomAnimation: false,
    fadeAnimation: false,
    markerZoomAnimation: false,
    inertia: false,
  });
  // Leaflet rounds every point to a whole pixel, which makes the distance circle look dented.
  map.latLngToLayerPoint = (place) => map.project(L.latLng(place)).subtract(map.getPixelOrigin());
  map.setView([39, 35], 6, { animate: false });

  const renderers = {};
  Object.entries(PANES).forEach(([name, z]) => {
    map.createPane(name).style.zIndex = z;
    renderers[name] = L.svg({ pane: name, padding: 0.5 });
  });
  const style = (pane, className, extra) => ({
    pane, renderer: renderers[pane], className, interactive: false, ...extra,
  });

  const quakeLayer = L.layerGroup().addTo(map);
  const overLayer = L.layerGroup().addTo(map);
  const labels = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  labels.setAttribute('class', 'map-labels');
  labels.setAttribute('aria-hidden', 'true');
  const tip = document.createElement('div');
  tip.className = 'tip';
  tip.hidden = true;
  box.append(labels, tip);

  let provinces = [];
  const lines = new Map();      // province -> its border line
  let state = null;             // { province, km, result, format }
  let picked = null;
  let mode = 'circle';
  let fitting = false;          // true while the code itself moves the map
  let names = [];
  let circles = [];             // { q, layer }
  let nearFill = null;
  let ring = null;

  const point = (lat, lon) => map.latLngToContainerPoint([lat, lon]);
  const factor = () => {
    const pxPerKm = (EARTH_PX * 2 ** map.getZoom()) / 6371 / Math.cos((state.province.lat * Math.PI) / 180);
    // Circles shrink a little when the map is zoomed out, so dense places stay readable.
    return Math.min(Math.max(Math.sqrt(pxPerKm / 2.8), 0.4), 1.5);
  };
  const radiusOf = (q) => Math.max(radius(q.mag, factor()), 5);

  function setProvinces(list) {
    if (provinces.length) return;
    provinces = list;
    list.forEach((p) => {
      L.geoJSON(p.shape, { ...style('land', 'm-land'), smoothFactor: 0.5 }).addTo(map);
      const line = L.geoJSON(p.shape, { ...style('lines', 'm-line'), smoothFactor: 0.5 });
      lines.set(p, line.addTo(map));
    });
  }

  function setMode(next) { mode = next; handlers.onView(next); }

  function chooseBorder() {
    lines.forEach((group, p) => group.eachLayer(
      (layer) => layer.getElement()?.classList.toggle('is-chosen', p === state.province),
    ));
    lines.get(state.province)?.bringToFront();
  }

  // Everything that depends on the chosen province, distance and earthquake.
  function drawLayers() {
    const { province, km, result } = state;
    quakeLayer.clearLayers();
    overLayer.clearLayers();
    const points = circlePoints(province.lat, province.lon, km);
    nearFill = L.polygon(points, style('near', 'm-near', { smoothFactor: 0 })).addTo(overLayer);
    // Large circles first, small ones on top, so nothing is buried.
    const add = (q, kind) => {
      const layer = L.circleMarker([q.lat, q.lon], style('quakes', `quake ${kind}`)).addTo(quakeLayer);
      circles.push({ q, layer });
    };
    circles = [];
    [...result.outside].sort((a, b) => b.mag - a.mag).forEach((q) => add(q, 'out'));
    [...result.near].sort((a, b) => b.mag - a.mag).forEach((q) => add(q, q.mag >= 6 ? 'big' : 'small'));
    box.classList.toggle('is-dense', result.near.length > 250);

    ring = L.polygon(points, style('over', 'm-ring', { smoothFactor: 0 })).addTo(overLayer);
    if (picked) {
      const at = [picked.lat, picked.lon];
      L.polyline([[province.lat, province.lon], at], style('over', 'm-measure')).addTo(overLayer);
      const dot = L.circleMarker(at, style('over', 'm-picked', { radius: radiusOf(picked) })).addTo(overLayer);
      const halo = L.circleMarker(at, style('over', 'm-picked-ring', { radius: radiusOf(picked) + 5 })).addTo(overLayer);
      circles.push({ q: picked, layer: dot, size: () => radiusOf(picked) });
      circles.push({ q: picked, layer: halo, size: () => radiusOf(picked) + 5 });
    }
    L.marker([province.lat, province.lon], {
      icon: L.divIcon({ className: 'm-centre', iconSize: null }), interactive: false, keyboard: false,
    }).addTo(overLayer);
    resize();
    chooseBorder();
  }

  function resize() {
    if (!state) return;
    const f = factor();
    circles.forEach(({ q, layer, size }) => layer.setRadius(size ? size() : radius(q.mag, f)));
  }

  function words() {
    if (!state) return;
    const { x: w, y: h } = map.getSize();
    const top = ring.getLatLngs()[0]
      .map((p) => map.latLngToContainerPoint(p))
      .reduce((a, b) => (b.y < a.y ? b : a));
    names = drawLabels(labels, {
      width: w, height: h, point, radiusOf, ringTop: top, provinces,
      chosen: state.province, km: state.km, result: state.result, format: state.format,
      picked, country: mode === 'country',
    });
  }

  // Moves the map without switching to "free" mode.
  function move(action) {
    fitting = true;
    action();
    fitting = false;
    resize();
    words();
  }

  function fit(points, pad) {
    const top = map.getSize().x < 600 ? 44 : 0;   // on a phone the buttons cover the top of the map
    move(() => map.fitBounds(L.latLngBounds(points), {
      paddingTopLeft: [pad, pad + top], paddingBottomRight: [pad, pad], animate: false,
    }));
  }

  function fitCircle() {
    const { province, km } = state;
    const points = circlePoints(province.lat, province.lon, km);
    // A chosen earthquake beyond the line must be visible too.
    if (picked && picked.km > km) points.push([picked.lat, picked.lon]);
    const { x, y } = map.getSize();
    setMode('circle');
    fit(points, Math.round(Math.min(x, y) * 0.06 + 6));
  }

  function fitCountry() {
    setMode('country');
    fit(COUNTRY, 10);
  }

  function zoomAround(at, step) {
    const next = nextZoom(map.getZoom(), step, map.getMinZoom(), map.getMaxZoom());
    if (next !== null) map.setZoomAround(at, next, { animate: false });
  }

  function zoom(times) {
    const centre = picked ? point(picked.lat, picked.lon) : map.getSize().divideBy(2);
    // With an earthquake chosen the buttons zoom towards it, so no dragging is needed.
    zoomAround(centre, Math.log2(times));
  }

  // The visible width stays between about 0.2 and 31 degrees.
  function limitZoom() {
    const w = map.getSize().x;
    map.setMinZoom(Math.log2(w / 0.55 / EARTH_PX));
    map.setMaxZoom(Math.log2(w / 0.004 / EARTH_PX));
  }

  function find({ x, y }, slack) {
    const name = names.find(({ box: [a, b, c, d] }) => x >= a && x <= c && y >= b && y <= d);
    if (name) return name.q;
    let best = null;
    let bestDistance = Infinity;
    const f = factor();
    circles.forEach(({ q }) => {
      const p = point(q.lat, q.lon);
      const d = Math.hypot(p.x - x, p.y - y);
      if (d <= Math.max(radius(q.mag, f), slack) && d < bestDistance) { best = q; bestDistance = d; }
    });
    return best;
  }

  const provinceAt = ({ lat, lng }) => provinces.find((p) => isInShape(p.shape, lat, lng)) ?? null;

  map.on('movestart zoomstart', () => { tip.hidden = true; if (!fitting && mode !== 'free') setMode('free'); });
  map.on('move', () => { if (!fitting) words(); });
  map.on('zoomend', () => { if (!fitting && state) { resize(); words(); } });
  map.on('dragstart', () => box.classList.add('is-dragging'));
  map.on('dragend', () => box.classList.remove('is-dragging'));
  map.on('click', (event) => {
    if (!state) return;
    const q = find(event.containerPoint, input.isTouch() ? 18 : 8);
    if (q) { handlers.onQuake(q); return; }
    const p = provinceAt(event.latlng);
    if (p && p !== state.province) handlers.onProvince(p);
  });

  const input = attachInput(map, box, { tip, find, provinceAt, getState: () => state, zoom, zoomAround });

  const observer = new ResizeObserver(() => {
    move(() => { map.invalidateSize({ animate: false }); limitZoom(); });
    if (!state) return;
    if (mode === 'country') fitCountry(); else if (mode === 'circle') fitCircle();
  });
  observer.observe(box);
  move(limitZoom);

  return {
    setProvinces,
    show(next) {
      const refit = !state || state.province !== next.province || state.km !== next.km;
      state = next;
      if (refit) picked = null;
      // Draw first at the current view, then move to the new circle.
      drawLayers();
      if (refit) fitCircle(); else words();
    },
    pick(q) {
      picked = q;
      if (!state) return;
      drawLayers();
      if (q) {
        const { x, y } = point(q.lat, q.lon);
        const size = map.getSize();
        if (x < 24 || y < 24 || x > size.x - 24 || y > size.y - 24) { fitCircle(); return; }
      }
      words();
    },
    zoom,
    fitCircle,
    fitCountry,
    destroy() {
      observer.disconnect();
      input.detach();
      map.remove();
      labels.remove();
      tip.remove();
    },
  };
}
