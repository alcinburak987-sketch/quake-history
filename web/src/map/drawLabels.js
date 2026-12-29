// The words on the map: distance, province names, the three largest earthquakes.
// Leaflet has no collision handling, so they are placed here, in screen pixels,
// on an SVG that lies above the map.
const NS = 'http://www.w3.org/2000/svg';
const WIDE = 40;   // box of an earthquake name
const HIGH = 35;

function make(tag, attrs, parent) {
  const element = document.createElementNS(NS, tag);
  Object.entries(attrs).forEach(([key, v]) => element.setAttribute(key, v));
  parent.append(element);
  return element;
}

function text(parent, words, x, y, cls) {
  make('text', { x, y, class: cls, 'text-anchor': 'middle' }, parent).textContent = words;
}

// Boxes are [left, top, right, bottom].
const overlaps = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

// Remembers which parts of the map are already taken.
function createBoard(w, h) {
  // Text stays away from the map buttons in the top right corner.
  const taken = [[w - 190, 0, w, 60]];
  const free = (b) => b[0] > 2 && b[1] > 2 && b[2] < w - 2 && b[3] < h - 2 && !taken.some((o) => overlaps(b, o));
  return {
    reserve: (b) => taken.push(b),
    // The rule for every name: try the places in order, take the first free box, remember it.
    firstFree(spots, boxOf, allowed = () => true) {
      const spot = spots.find((s) => free(boxOf(s)) && allowed(s));
      if (spot) taken.push(boxOf(spot));
      return spot;
    },
  };
}

// The chosen province is named first and must not cover an earthquake that has a name.
function nameProvince(svg, board, p, { x, y }, { isChosen, country, marks }) {
  const half = p.name.length * (isChosen ? 5 : 4.1) + 3;
  let spots = [[x, y + 5], [x, y + 22], [x, y - 12]];
  if (isChosen) spots = [[x, y - 12], [x, y + 24]];
  else if (country) spots = [[x, y + 5]];
  const coversMark = ([a, b]) => isChosen && marks.some(
    (m) => m.x + m.r > a - half && m.x - m.r < a + half && m.y + m.r > b - 14 && m.y - m.r < b + 5,
  );
  const spot = board.firstFree(spots, ([a, b]) => [a - half, b - 14, a + half, b + 5], (s) => !coversMark(s));
  if (spot) text(svg, p.name, spot[0], spot[1], isChosen ? 't-chosen' : 't-name');
}

// Next to the circle first, then further away with a thin line back to it.
function placeQuakeName(svg, board, mark, marks) {
  const { q, x, y, r } = mark;
  const boxOf = ([a, b]) => [a, b, a + WIDE, b + HIGH];
  const clearOfCircles = (spot) => !marks.some(
    (o) => o !== mark && overlaps([o.x - o.r, o.y - o.r, o.x + o.r, o.y + o.r], boxOf(spot)),
  );
  for (const gap of [4, 24, 46, 70]) {
    const d = r + gap;
    const e = d * 0.72;
    const spots = [
      [x + d, y - HIGH / 2], [x - d - WIDE, y - HIGH / 2], [x - WIDE / 2, y - d - HIGH], [x - WIDE / 2, y + d],
      [x + e, y - e - HIGH], [x - e - WIDE, y + e], [x + e, y + e], [x - e - WIDE, y - e - HIGH],
    ];
    const spot = board.firstFree(spots, boxOf, clearOfCircles);
    if (!spot) continue;
    const [a, b] = spot;
    if (gap > 4) {
      const ex = Math.min(Math.max(x, a), a + WIDE);
      const ey = Math.min(Math.max(y, b), b + HIGH);
      const length = Math.hypot(ex - x, ey - y);
      make('path', { d: `M${x + ((ex - x) * r) / length} ${y + ((ey - y) * r) / length}L${ex} ${ey}`, class: 'm-lead' }, svg);
    }
    return { q, box: boxOf(spot) };
  }
  return null;
}

// Returns the boxes of the earthquake names, so a click on a name also works.
export function drawLabels(svg, {
  width: w, height: h, point, radiusOf, ringTop, km, provinces, chosen, result, picked, country, format,
}) {
  svg.replaceChildren();
  const board = createBoard(w, h);
  const seen = (x, y) => x > 0 && y > 0 && x < w && y < h;

  if (ringTop.y > 22 && !country) {
    text(svg, `${km} km`, ringTop.x, ringTop.y - 7, 't-ring');
    board.reserve([ringTop.x - 28, ringTop.y - 24, ringTop.x + 28, ringTop.y]);
  }
  const centre = point(chosen.lat, chosen.lon);
  board.reserve([centre.x - 6, centre.y - 6, centre.x + 6, centre.y + 6]);

  // Name the largest three, and the chosen one, directly on the map.
  const named = result.strongest
    .filter((q) => q.mag >= 5 || result.near.length < 10)
    .slice(0, country ? 0 : 3);
  if (picked && !named.some((q) => q.id === picked.id)) named.unshift(picked);
  const marks = named
    .map((q) => ({ q, ...point(q.lat, q.lon), r: radiusOf(q) + (picked?.id === q.id ? 6 : 1) }))
    .filter((m) => seen(m.x, m.y));

  nameProvince(svg, board, chosen, centre, { isChosen: true, country, marks });

  const names = marks.map((mark) => placeQuakeName(svg, board, mark, marks)).filter(Boolean);
  names.forEach(({ q, box: [a, b] }) => {
    const group = make('g', { class: 't-quake' }, svg);
    text(group, format.mag(q.mag), a + WIDE / 2, b + 16, 'mag');
    text(group, String(q.year), a + WIDE / 2, b + 32, 'year');
  });

  // Other province names, only where there is room.
  provinces.forEach((p) => {
    if (p !== chosen) nameProvince(svg, board, p, point(p.lat, p.lon), { isChosen: false, country, marks });
  });
  return names;
}
