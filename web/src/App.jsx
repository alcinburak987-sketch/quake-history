import { useEffect, useMemo, useRef, useState } from 'react';
import About from './components/About.jsx';
import Header from './components/Header.jsx';
import Intro from './components/Intro.jsx';
import MapSection from './components/MapSection.jsx';
import PickedBar from './components/PickedBar.jsx';
import Problem from './components/Problem.jsx';
import QuakeList, { PAGE } from './components/QuakeList.jsx';
import Strongest from './components/Strongest.jsx';
import TimeBand from './components/TimeBand.jsx';
import { DEFAULT_PROVINCE, writeAddress } from './lib/address.js';
import { makeFormat } from './lib/format.js';
import { selectQuakes, sortEvents } from './lib/select.js';
import { TEXT } from './text.js';
import { useAddress } from './useAddress.js';
import { useData } from './useData.js';

export default function App() {
  const [{ il, km, lang }, change] = useAddress();
  const { status, data, retry } = useData();
  const t = TEXT[lang];
  const format = useMemo(() => makeFormat(lang), [lang]);

  const provinces = data?.provinces ?? [];
  const province = provinces.find((p) => p.key === il) ?? provinces.find((p) => p.key === DEFAULT_PROVINCE) ?? null;
  const result = useMemo(
    () => (province ? selectQuakes(data.quakes, province, km) : null),
    [data, province, km],
  );

  // The chosen earthquake and the list position belong to one province and distance.
  const view = `${province?.key} ${km}`;
  const [selection, setSelection] = useState({ view, id: null, rows: PAGE });
  const [sort, setSort] = useState({ by: 'date', down: true });
  if (selection.view !== view) setSelection({ view, id: null, rows: PAGE });
  const rows = selection.view === view ? selection.rows : PAGE;
  const picked = (selection.view === view && selection.id !== null && result?.all[selection.id]) || null;
  const mapRef = useRef(null);

  const pick = (q) => setSelection((s) => ({ ...s, id: q ? q.id : null }));
  const setRows = (next) => setSelection((s) => ({ ...s, rows: next }));

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = province ? `${province.name} | ${t.site}` : t.site;
  }, [lang, province, t]);

  // Wrong values in the address are replaced by the ones really shown.
  useEffect(() => {
    if (province) window.history.replaceState(null, '', writeAddress({ il: province.key, km, lang }) + window.location.hash);
  }, [province, km, lang]);

  function sortBy(by) {
    // First click: newest and strongest, but nearest and shallowest.
    setSort({ by, down: sort.by === by ? !sort.down : by === 'date' || by === 'mag' });
    setRows(PAGE);
  }

  // The error block disappears, so focus goes to the heading above it, which stays.
  function retryLoad() {
    document.getElementById('title').focus();
    retry();
  }

  function showInList() {
    const place = sortEvents(result.near, sort).findIndex((q) => q.id === picked.id);
    if (place >= rows) setRows(Math.ceil((place + 1) / PAGE) * PAGE);
    requestAnimationFrame(() => {
      const row = document.querySelector(`tr[data-id="${picked.id}"]`);
      row?.scrollIntoView({ block: 'center' });
      row?.querySelector('button').focus({ preventScroll: true });
    });
  }

  const chooseProvince = (p) => change({ il: p.key });
  const chooseKm = (value) => change({ km: value });

  return (
    <>
      {result && <a className="skip" href="#list">{t.skip}</a>}
      <Header t={t} lang={lang} onLang={(value) => change({ lang: value })} />
      <main data-state={status}>
        <Intro
          t={t} format={format} status={status} provinces={provinces} province={province}
          km={km} result={result} onProvince={chooseProvince} onKm={chooseKm}
        />
        {result && (
          <>
            <MapSection
              t={t} format={format} provinces={provinces} province={province} km={km} result={result}
              picked={picked} mapRef={mapRef} onPick={pick} onProvince={chooseProvince} onShowInList={showInList}
            />
            <Strongest t={t} format={format} result={result} picked={picked} onPick={pick} />
            <TimeBand t={t} format={format} province={province} km={km} result={result} picked={picked} onPick={pick} />
            <section className="list" id="list" aria-labelledby="list-title" tabIndex="-1">
              <QuakeList
                t={t} format={format} events={result.near} picked={picked} sort={sort} rows={rows}
                onSort={sortBy} onMore={() => setRows(rows + PAGE)} onPick={pick}
              />
              <About t={t} format={format} lastDate={data.quakes[data.quakes.length - 1].date} />
            </section>
          </>
        )}
        {status === 'error' && <Problem t={t} onRetry={retryLoad} />}
      </main>
      {result && <PickedBar t={t} format={format} quake={picked} mapRef={mapRef} />}
    </>
  );
}
