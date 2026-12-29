// A small SVG map: borders, distance circle, earthquakes. No tiles, no library.
// app.js only uses: show(), pick(), fitCircle(), fitCountry(), zoom(), and the callbacks.
const NS = 'http://www.w3.org/2000/svg';
const RAD = Math.PI / 180;
const KM_PER_UNIT = 6371.0088;

// Mercator, in radians. y grows to the south.
const px = (lon) => lon * RAD;
const py = (lat) => -Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2));

export const radius = (mag, f = 1) => 2.3 * 1.85 ** (mag - 4) * f;

function make(tag, attrs, parent) {
  const el = document.createElementNS(NS, tag);
  Object.entries(attrs || {}).forEach(([k, v]) => el.setAttribute(k, v));
  if (parent) parent.append(el);
  return el;
}

// Points at a fixed distance from the centre, so the drawn line and the counted distance agree.
function ring(lat, lon, km) {
  const d = km / KM_PER_UNIT;
  const points = [];
  for (let i = 0; i < 90; i += 1) {
    const b = (i * 4) * RAD;
    const la = Math.asin(Math.sin(lat * RAD) * Math.cos(d) + Math.cos(lat * RAD) * Math.sin(d) * Math.cos(b));
    const lo = lon * RAD + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(lat * RAD), Math.cos(d) - Math.sin(lat * RAD) * Math.sin(la));
    points.push([lo, py(la / RAD)]);
  }
  return points;
}

export function createMap(box, { onQuake, onProvince, tip, onView }) {
  const svg = make('svg', { 'aria-hidden': 'true' }, box);
  const land = make('g', { class: 'm-land' }, svg);
  const nearFill = make('path', { class: 'm-near' }, svg);
  const lines = make('g', { class: 'm-lines' }, svg);
  const quakesG = make('g', { class: 'm-quakes' }, svg);
  const over = make('g', {}, svg);
  const tipEl = document.createElement('div');
  tipEl.className = 'tip';
  tipEl.hidden = true;
  box.append(tipEl);

  let provinces = [];
  let state = null;       // { province, km, result, format }
  let picked = null;
  let w = 0; let h = 0;
  let k = 1; let tx = 0; let ty = 0;   // screen = world * k + t
  let mode = 'circle';
  let hits = [];

  const sx = (x) => x * k + tx;
  const sy = (y) => y * k + ty;

  function setProvinces(list) {
    provinces = list;
    list.forEach((p) => {
      const polys = p.shape.type === 'Polygon' ? [p.shape.coordinates] : p.shape.coordinates;
      const d = polys.map((poly) => poly.map((r) => `M${r.map(([lo, la]) => `${px(lo).toFixed(6)} ${py(la).toFixed(6)}`).join('L')}Z`).join('')).join('');
      p.path = make('path', { d, 'fill-rule': 'evenodd' }, land);
      p.line = make('path', { d }, lines);
    });
  }

  function fitPoints(points, pad) {
    const xs = points.map((p) => p[0]); const ys = points.map((p) => p[1]);
    const x0 = Math.min(...xs); const x1 = Math.max(...xs); const y0 = Math.min(...ys); const y1 = Math.max(...ys);
    const top = w < 600 ? 44 : 0;   // on a phone the button row covers the top of the map
    k = Math.min((w - pad * 2) / (x1 - x0), (h - top - pad * 2) / (y1 - y0));
    tx = w / 2 - ((x0 + x1) / 2) * k;
    ty = (h + top) / 2 - ((y0 + y1) / 2) * k;
  }

  function setMode(next) { mode = next; onView(mode); }

  function fitCircle() {
    const { province, km } = state;
    const points = ring(province.lat, province.lon, km);
    // A chosen earthquake beyond the line must be visible too.
    if (picked && picked.km > km) points.push([px(picked.lon), py(picked.lat)]);
    fitPoints(points, Math.min(w, h) * 0.06 + 6);
    setMode('circle');
    draw();
  }

  function fitCountry() {
    fitPoints([[px(25.6), py(35.8)], [px(44.9), py(42.2)]], 10);
    setMode('country');
    draw();
  }

  function zoom(factor, cx = w / 2, cy = h / 2) {
    const next = Math.min(Math.max(k * factor, w / 0.55), w / 0.004);
    const f = next / k;
    tx = cx - (cx - tx) * f; ty = cy - (cy - ty) * f; k = next;
    setMode('free');
    draw();
  }

  function pan(dx, dy) { tx += dx; ty += dy; if (mode !== 'free') setMode('free'); draw(); }

  function text(str, x, y, cls, anchor, parent = over) {
    const t = make('text', { x, y, class: cls, 'text-anchor': anchor }, parent);
    t.textContent = str;
    return t;
  }

  function draw() {
    if (!state || !w) return;
    const { province, km, result, format } = state;
    const move = `translate(${tx} ${ty}) scale(${k})`;
    land.setAttribute('transform', move);
    lines.setAttribute('transform', move);
    provinces.forEach((p) => p.line.classList.toggle('is-chosen', p === province));
    lines.append(province.line);   // chosen border on top

    const line = ring(province.lat, province.lon, km).map(([x, y]) => [sx(x), sy(y)]);
    const ringD = `M${line.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L')}Z`;
    nearFill.setAttribute('d', ringD);

    // Circles shrink a little when the map is zoomed out, so dense places stay readable.
    const cosLat = Math.cos(province.lat * RAD);
    const pxPerKm = k / KM_PER_UNIT / cosLat;
    const f = Math.min(Math.max(Math.sqrt(pxPerKm / 2.8), 0.4), 1.5);
    const seen = (x, y, r) => x > -r && y > -r && x < w + r && y < h + r;
    hits = [];
    const html = [];
    const place = (q, cls) => {
      const x = sx(px(q.lon)); const y = sy(py(q.lat)); const r = radius(q.mag, f);
      if (!seen(x, y, r)) return;
      hits.push({ q, x, y, r });
      html.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" class="${cls}"/>`);
    };
    // Large circles first, small ones on top, so nothing is buried.
    [...result.outside].sort((a, b) => b.mag - a.mag).forEach((q) => place(q, 'out'));
    [...result.near].sort((a, b) => b.mag - a.mag).forEach((q) => place(q, q.mag >= 6 ? 'big' : 'small'));
    quakesG.innerHTML = html.join('');
    quakesG.classList.toggle('dense', result.near.length > 250);

    over.replaceChildren();
    make('path', { d: ringD, class: 'm-ring' }, over);
    const cx = sx(px(province.lon)); const cy = sy(py(province.lat));

    const boxes = [];
    const free = (b) => b[0] > 2 && b[1] > 2 && b[2] < w - 2 && b[3] < h - 2
      && !boxes.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
    // Keep text away from the map buttons in the top right corner.
    boxes.push([w - 190, 0, w, 60]);

    const top = line.reduce((a, b) => (b[1] < a[1] ? b : a));
    if (top[1] > 22 && mode !== 'country') {
      text(`${km} km`, top[0], top[1] - 7, 't-ring', 'middle');
      boxes.push([top[0] - 28, top[1] - 24, top[0] + 28, top[1]]);
    }

    if (picked) {
      const x = sx(px(picked.lon)); const y = sy(py(picked.lat)); const r = Math.max(radius(picked.mag, f), 5);
      make('path', { d: `M${cx} ${cy}L${x} ${y}`, class: 'm-measure' }, over);
      make('circle', { cx: x, cy: y, r, class: 'm-picked' }, over);
      make('circle', { cx: x, cy: y, r: r + 5, class: 'm-picked-ring' }, over);
    }

    make('rect', { x: cx - 4, y: cy - 4, width: 8, height: 8, class: 'm-centre' }, over);
    boxes.push([cx - 6, cy - 6, cx + 6, cy + 6]);

    // Name the largest three, and the chosen one, directly on the map.
    const named = result.strongest.filter((q) => q.mag >= 5 || result.near.length < 10).slice(0, mode === 'country' ? 0 : 3);
    if (picked && !named.some((q) => q.id === picked.id)) named.unshift(picked);
    const spotOf = (q) => ({ q, x: sx(px(q.lon)), y: sy(py(q.lat)), r: Math.max(radius(q.mag, f), 5) + (picked && picked.id === q.id ? 6 : 1) });
    const marks = named.map(spotOf).filter((m) => seen(m.x, m.y, 0));
    const names = [];
    const nameProvince = (p, chosen) => {
      const x = sx(px(p.lon)); const y = sy(py(p.lat));
      const half = p.name.length * (chosen ? 5 : 4.1) + 3;
      const spots = chosen ? [[x, y - 12], [x, y + 24]] : (mode === 'country' ? [[x, y + 5]] : [[x, y + 5], [x, y + 22], [x, y - 12]]);
      const hitsMark = ([a, b]) => chosen && marks.some((m) => m.x + m.r > a - half && m.x - m.r < a + half && m.y + m.r > b - 14 && m.y - m.r < b + 5);
      const spot = spots.find((s) => free([s[0] - half, s[1] - 14, s[0] + half, s[1] + 5]) && !hitsMark(s));
      if (!spot) return;
      boxes.push([spot[0] - half, spot[1] - 14, spot[0] + half, spot[1] + 5]);
      text(p.name, spot[0], spot[1], chosen ? 't-chosen' : 't-name', 'middle');
    };
    nameProvince(province, true);

    marks.forEach((m) => {
      const { q, x, y, r } = m;
      const wide = 40; const high = 35;
      // Try next to the circle first, then further away with a thin line back to it.
      let spot = null;
      for (const gap of [4, 24, 46, 70]) {
        const d = r + gap; const e = d * 0.72;
        spot = [
          [x + d, y - high / 2], [x - d - wide, y - high / 2], [x - wide / 2, y - d - high], [x - wide / 2, y + d],
          [x + e, y - e - high], [x - e - wide, y + e], [x + e, y + e], [x - e - wide, y - e - high],
        ].find(([a, b]) => free([a, b, a + wide, b + high])
          && !marks.some((o) => o !== m && o.x + o.r > a && o.x - o.r < a + wide && o.y + o.r > b && o.y - o.r < b + high));
        if (spot) { spot.far = gap > 4; break; }
      }
      if (!spot) return;
      const [a, b] = spot;
      boxes.push([a, b, a + wide, b + high]);
      if (spot.far) {
        const ex = Math.min(Math.max(x, a), a + wide); const ey = Math.min(Math.max(y, b), b + high);
        const len = Math.hypot(ex - x, ey - y);
        make('path', { d: `M${x + ((ex - x) * r) / len} ${y + ((ey - y) * r) / len}L${ex} ${ey}`, class: 'm-lead' }, over);
      }
      names.push([q, a, b, wide]);
      hits.push({ q, box: [a, b, a + wide, b + high] });
    });
    names.forEach(([q, a, b, wide]) => {
      const g = make('g', { class: 't-quake' }, over);
      text(format.mag(q.mag), a + wide / 2, b + 16, 'mag', 'middle', g);
      text(String(q.year), a + wide / 2, b + 32, 'year', 'middle', g);
    });

    // Other province names, only where there is room.
    provinces.forEach((p) => { if (p !== province) nameProvince(p, false); });
  }

  function find(x, y, slack) {
    const inLabel = hits.find((o) => o.box && x >= o.box[0] && x <= o.box[2] && y >= o.box[1] && y <= o.box[3]);
    if (inLabel) return inLabel.q;
    let best = null; let bestD = Infinity;
    hits.forEach((o) => {
      if (o.box) return;
      const d = Math.hypot(o.x - x, o.y - y);
      if (d <= Math.max(o.r, slack) && d < bestD) { best = o.q; bestD = d; }
    });
    return best;
  }

  const at = (e) => { const b = svg.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const provinceAt = (e) => {
    const el = document.elementsFromPoint(e.clientX, e.clientY).find((n) => n.parentNode === land);
    return el ? provinces.find((p) => p.path === el) : null;
  };

  // Mouse: drag to move, click to choose. Touch: tap to choose, one finger scrolls the page.
  let drag = null; let moved = false;
  svg.addEventListener('pointerdown', (e) => {
    moved = false;
    if (e.pointerType === 'mouse' && e.button === 0) { drag = [e.clientX, e.clientY]; }
  });
  svg.addEventListener('pointermove', (e) => {
    if (drag && e.buttons === 1) {
      const dx = e.clientX - drag[0]; const dy = e.clientY - drag[1];
      if (moved || Math.hypot(dx, dy) > 4) {
        if (!moved) { svg.setPointerCapture(e.pointerId); box.classList.add('is-dragging'); }
        moved = true; drag = [e.clientX, e.clientY]; tipEl.hidden = true; pan(dx, dy);
      }
      return;
    }
    if (e.pointerType !== 'mouse') return;
    const [x, y] = at(e);
    const q = find(x, y, 8);
    const p = q ? null : provinceAt(e);
    svg.style.cursor = q || (p && p !== state.province) ? 'pointer' : 'grab';
    const words = q ? tip(q) : (p && p !== state.province ? p.name : '');
    tipEl.hidden = !words;
    if (words) {
      tipEl.textContent = words;
      const half = tipEl.offsetWidth / 2;
      tipEl.style.left = `${Math.min(Math.max(x, half + 4), w - half - 4)}px`;
      tipEl.style.top = `${y < 60 ? y + 22 : y - 44}px`;
    }
  });
  const release = () => { drag = null; box.classList.remove('is-dragging'); };
  svg.addEventListener('pointerup', release);
  svg.addEventListener('pointercancel', release);
  svg.addEventListener('pointerleave', () => { tipEl.hidden = true; });
  svg.addEventListener('click', (e) => {
    if (moved) { moved = false; return; }
    const [x, y] = at(e);
    const q = find(x, y, e.pointerType === 'touch' ? 18 : 8);
    if (q) { onQuake(q); return; }
    const p = provinceAt(e);
    if (p && p !== state.province) onProvince(p);
  });
  svg.addEventListener('wheel', (e) => {
    if (!e.ctrlKey && !e.metaKey) return;   // a plain wheel scrolls the page
    e.preventDefault();
    const [x, y] = at(e);
    zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, x, y);
  }, { passive: false });

  let pinch = null;
  const two = (e) => {
    const b = svg.getBoundingClientRect(); const [a, c] = e.touches;
    return { x: (a.clientX + c.clientX) / 2 - b.left, y: (a.clientY + c.clientY) / 2 - b.top, d: Math.hypot(a.clientX - c.clientX, a.clientY - c.clientY) };
  };
  svg.addEventListener('touchstart', (e) => { if (e.touches.length === 2) { e.preventDefault(); pinch = two(e); } }, { passive: false });
  svg.addEventListener('touchmove', (e) => {
    if (e.touches.length !== 2 || !pinch) return;
    e.preventDefault();
    const now = two(e);
    tx += now.x - pinch.x; ty += now.y - pinch.y;
    zoom(now.d / pinch.d, now.x, now.y);
    pinch = now;
  }, { passive: false });
  svg.addEventListener('touchend', () => { pinch = null; });

  box.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key];
    if (step) { e.preventDefault(); pan(...step); }
    if (e.key === '+' || e.key === '=') zoom(1.4);
    if (e.key === '-') zoom(1 / 1.4);
  });

  // Returns true when the box has a new, usable size.
  function measure() {
    const nw = box.clientWidth; const nh = box.clientHeight;
    if ((nw === w && nh === h) || nw < 60 || nh < 60) return false;
    w = nw; h = nh;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    return true;
  }

  new ResizeObserver(() => {
    if (!measure() || !state) return;
    if (mode === 'country') fitCountry(); else if (mode === 'circle') fitCircle(); else draw();
  }).observe(box);

  return {
    setProvinces,
    show(next, refit) { state = next; if (refit) picked = null; measure(); if (!w) return; if (refit) fitCircle(); else draw(); },
    pick(q) {
      picked = q;
      if (q && w) {
        const x = sx(px(q.lon)); const y = sy(py(q.lat));
        if (x < 24 || y < 24 || x > w - 24 || y > h - 24) { fitCircle(); return; }
      }
      draw();
    },
    // With an earthquake chosen the buttons zoom towards it, so no dragging is needed.
    zoom(factor) {
      if (picked) zoom(factor, sx(px(picked.lon)), sy(py(picked.lat))); else zoom(factor);
    },
    fitCircle, fitCountry,
    get mode() { return mode; },
  };
}
