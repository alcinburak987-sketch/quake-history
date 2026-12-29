import { useEffect, useRef } from 'react';
import { compass } from '../lib/geo.js';
import Depth from './Depth.jsx';

// The details of the chosen earthquake, under the map.
export default function QuakeLabel({ t, format, province, quake, near, onPick, onShowInList, onClear }) {
  const box = useRef(null);
  const pressed = useRef(null);   // which step button was used

  // After a step the focus stays on the same button, or moves on if it is now disabled.
  useEffect(() => {
    if (!pressed.current) return;
    const again = box.current.querySelector(`[data-step="${pressed.current}"]`);
    (again.disabled ? box.current.querySelector('button:not(:disabled)') : again).focus();
    pressed.current = null;
  }, [quake]);

  if (!quake) {
    return <article className="label is-empty" aria-live="polite" ref={box}><p>{t.labelEmpty}</p></article>;
  }

  const index = near.findIndex((q) => q.id === quake.id);   // -1: outside the distance
  const step = (name, to) => (
    <button type="button" data-step={name} disabled={!near[to]} onClick={() => { pressed.current = name; onPick(near[to]); }}>
      {t[name]}
    </button>
  );
  const direction = t.dirs[compass(province.lat, province.lon, quake.lat, quake.lon)];

  return (
    <article className="label" aria-live="polite" ref={box}>
      <div className="label-text">
        <h3><span className="mag">{format.mag(quake.mag)}</span><span className="unit">{t.labelMag}</span></h3>
        <p className="when">{`${format.long(quake.date)}, ${format.clock(quake.date)}`}</p>
        <p>
          {`${t.labelPlace(province.name, format.km(quake.km), direction)}. `}
          {quake.depth === null
            ? <>{t.colDepth} <Depth t={t} format={format} depth={null} />.</>
            : `${t.labelDepth(format.whole(quake.depth))}.`}
        </p>
        {index < 0 && <p className="outside">{t.labelOutside}</p>}
      </div>
      <div className="label-buttons">
        {index >= 0 && step('earlier', index - 1)}
        {index >= 0 && step('later', index + 1)}
        {index >= 0 && <button type="button" onClick={onShowInList}>{t.showInList}</button>}
        <button type="button" onClick={onClear}>{t.clear}</button>
      </div>
    </article>
  );
}
