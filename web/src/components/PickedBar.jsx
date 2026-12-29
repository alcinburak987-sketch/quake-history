import { useEffect, useState } from 'react';

// A bar at the bottom when an earthquake is chosen while the map is out of view.
export default function PickedBar({ t, format, quake, mapRef }) {
  const [mapSeen, setMapSeen] = useState(true);

  useEffect(() => {
    if (!mapRef.current || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(([entry]) => setMapSeen(entry.isIntersecting), { threshold: 0.25 });
    observer.observe(mapRef.current);
    return () => observer.disconnect();
  }, [mapRef]);

  const shown = Boolean(quake) && !mapSeen;
  useEffect(() => {
    document.body.classList.toggle('has-bar', shown);
  }, [shown]);

  if (!shown) return null;

  function showMap() {
    mapRef.current.scrollIntoView({ block: 'center' });
    mapRef.current.focus({ preventScroll: true });
  }

  return (
    <div className="picked">
      <p><strong>{format.mag(quake.mag)}</strong> {format.long(quake.date)}</p>
      <button type="button" className="button" onClick={showMap}>{t.showOnMap}</button>
    </div>
  );
}
