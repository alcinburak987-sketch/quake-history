// Numbers for the two drawings on the dark band. No React here.
export const FIRST_YEAR = 1904;

// A date as a year with a fraction, for example mid 1999 is about 1999.5.
export function yearPosition(q) {
  const start = Date.UTC(q.year, 0, 1);
  const share = (q.date - start) / (Date.UTC(q.year + 1, 0, 1) - start);
  return q.year + Math.min(Math.max(share, 0), 0.999);
}

// The top value of the bar chart: the next "round" number.
export function niceTop(n) {
  const steps = [2, 4, 6, 10, 20, 30, 40, 50, 60, 80, 100, 120, 150, 200, 250, 300, 400, 500];
  return steps.find((s) => s >= n) ?? Math.ceil(n / 100) * 100;
}

// Which earthquakes get a name on the timeline: the chosen one first, then the
// strongest, and only when the name does not overlap an earlier one or its line.
export function placeNames(quakes, { x, y, width, floor }) {
  const used = [];
  return quakes.flatMap((q) => {
    const wide = 72;
    const cx = Math.min(Math.max(x(q), wide / 2), width - wide / 2);
    const cy = y(q.mag) - 7;
    const box = [cx - wide / 2, cy - 15, cx + wide / 2, cy + 3];
    if (used.some((o) => box[0] < o[2] && box[2] > o[0] && box[1] < o[3] && box[3] > o[1])) return [];
    used.push(box, [x(q) - 3, y(q.mag), x(q) + 3, floor]);
    return [{ q, x: cx, y: cy }];
  });
}
