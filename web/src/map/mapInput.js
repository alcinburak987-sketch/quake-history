// Pointer, wheel and keyboard on the map. createQuakeMap.js says what they do.
import { isShortcut } from '../lib/keys.js';
import { wheelStep } from './zoom.js';

const ARROWS = { ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, -60], ArrowDown: [0, 60] };

export function attachInput(map, box, { tip, find, provinceAt, getState, zoom, zoomAround }) {
  let pointer = 'mouse';   // how the last press was made

  // Only a mouse drags the map: one finger has to scroll the page. Pointer events
  // come before the touch events that Leaflet listens to, so this is in time.
  function press(event) {
    pointer = event.pointerType;
    if (pointer === 'mouse') map.dragging.enable(); else map.dragging.disable();
  }

  function hover(event) {
    const state = getState();
    if (!state || event.pointerType !== 'mouse' || event.buttons) return;
    const at = map.mouseEventToContainerPoint(event);
    const q = find(at, 8);
    const p = q ? null : provinceAt(map.containerPointToLatLng(at));
    const other = p && p !== state.province;
    box.style.cursor = q || other ? 'pointer' : 'grab';
    let label = other ? p.name : '';
    if (q) label = `${state.format.mag(q.mag)}, ${state.format.long(q.date)}`;
    tip.hidden = !label;
    if (!label) return;
    tip.textContent = label;
    const half = tip.offsetWidth / 2;
    tip.style.left = `${Math.min(Math.max(at.x, half + 4), map.getSize().x - half - 4)}px`;
    tip.style.top = `${at.y < 60 ? at.y + 22 : at.y - 44}px`;
  }

  const leave = () => { tip.hidden = true; };

  function wheel(event) {
    if (!event.ctrlKey && !event.metaKey) return;   // a plain wheel scrolls the page
    event.preventDefault();
    zoomAround(map.mouseEventToContainerPoint(event), wheelStep(event.deltaY, event.deltaMode));
  }

  function key(event) {
    if (isShortcut(event)) return;
    const step = ARROWS[event.key];
    if (step) { event.preventDefault(); map.panBy(step, { animate: false }); }
    if (event.key === '+' || event.key === '=') zoom(1.4);
    if (event.key === '-') zoom(1 / 1.4);
  }

  const listeners = [
    ['pointerdown', press], ['pointermove', hover], ['pointerleave', leave],
    ['wheel', wheel, { passive: false }], ['keydown', key],
  ];
  listeners.forEach(([type, handler, options]) => box.addEventListener(type, handler, options));

  return {
    // A finger needs a larger target. Not read from the click: Safari may not say there.
    isTouch: () => pointer === 'touch',
    detach: () => listeners.forEach(([type, handler]) => box.removeEventListener(type, handler)),
  };
}
