// How far one zoom request moves the map. Zoom levels are Leaflet's: +1 doubles the scale.
const WHEEL_STEP = Math.log2(1.2);   // the most one wheel event can zoom
const NOTCH_PX = 50;                 // a mouse wheel notch is at least this far
const LINE_PX = 100 / 3;             // some browsers count in lines, three to a notch

// A touchpad pinch sends many small events, a mouse few large ones,
// so the step follows the distance. deltaMode 0 is pixels, anything else lines or pages.
export function wheelStep(deltaY, deltaMode = 0) {
  const pixels = deltaY * (deltaMode === 0 ? 1 : LINE_PX);
  const share = Math.min(Math.max(-pixels / NOTCH_PX, -1), 1);
  return share * WHEEL_STEP;
}

// The new zoom level, or null when a limit means that nothing would change.
// Leaflet moves the map even then, so the caller has to stop first.
export function nextZoom(current, step, min, max) {
  const next = Math.min(Math.max(current + step, min), max);
  return Math.abs(next - current) < 1e-6 ? null : next;
}
