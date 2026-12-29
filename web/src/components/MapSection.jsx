import { useEffect, useRef, useState } from 'react';
import { createQuakeMap } from '../map/createQuakeMap.js';
import QuakeLabel from './QuakeLabel.jsx';
import SizeKey from './SizeKey.jsx';

// Connects React to the Leaflet map: React holds the choices, the map only draws them.
export default function MapSection({ t, format, provinces, province, km, result, picked, mapRef, onPick, onProvince, onShowInList }) {
  const map = useRef(null);
  const handlers = useRef({});
  handlers.current = { onPick, onProvince };
  const [mode, setMode] = useState('circle');

  useEffect(() => {
    map.current = createQuakeMap(mapRef.current, {
      onQuake: (q) => handlers.current.onPick(q),
      onProvince: (p) => handlers.current.onProvince(p),
      onView: setMode,
    });
    return () => { map.current.destroy(); map.current = null; };
  }, [mapRef]);

  useEffect(() => {
    map.current.setProvinces(provinces);
    map.current.show({ province, km, result, format });
  }, [provinces, province, km, result, format]);

  useEffect(() => { map.current.pick(picked); }, [picked]);

  function clear() {
    onPick(null);
    mapRef.current.focus({ preventScroll: true });
  }

  const zoomButton = (label, times, path) => (
    <button type="button" aria-label={label} title={label} onClick={() => map.current.zoom(times)}>
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d={path} /></svg>
    </button>
  );

  return (
    <section className="map-area" aria-labelledby="map-title">
      <h2 id="map-title" className="sr">{t.mapTitle}</h2>
      <div
        ref={mapRef} className="map" tabIndex="0" role="group" aria-describedby="map-help"
        aria-label={t.mapLabel(province.name, km, format.whole(result.near.length))}
      />
      <div className="map-tools">
        {zoomButton(t.zoomIn, 1.5, 'M8 2v12M2 8h12')}
        {zoomButton(t.zoomOut, 1 / 1.5, 'M2 8h12')}
        <button type="button" className="wide" onClick={() => (mode === 'circle' ? map.current.fitCountry() : map.current.fitCircle())}>
          {mode === 'circle' ? t.wholeCountry : t.backToCircle(province.name)}
        </button>
      </div>
      <QuakeLabel
        t={t} format={format} province={province} quake={picked} near={result.near}
        onPick={onPick} onShowInList={onShowInList} onClear={clear}
      />
      <div className="map-key">
        <SizeKey label={t.sizeKey} />
        <p>{t.sizeNote}</p>
        <p>{t.outsideNote}</p>
        <p id="map-help"><span className="for-mouse">{t.helpMouse}</span><span className="for-touch">{t.helpTouch}</span></p>
      </div>
    </section>
  );
}
