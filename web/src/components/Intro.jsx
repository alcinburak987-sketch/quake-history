import DistancePicker from './DistancePicker.jsx';
import ProvinceBox from './ProvinceBox.jsx';

const WIDER = { 50: 100, 100: 200 };

// The question, the two choices and the answer in one sentence.
export default function Intro({ t, format, status, provinces, province, km, result, onProvince, onKm }) {
  const n = result?.near.length;
  const [before, strong, after] = result ? t.summary(km, n ? format.whole(n) : 0) : [];
  const wider = WIDER[km];

  function widen() {
    onKm(wider);
    requestAnimationFrame(() => document.querySelector('input[name="km"]:checked')?.focus());
  }

  return (
    <section className="intro" aria-labelledby="title">
      <h1 id="title" tabIndex="-1">{province ? t.title(province.name) : t.site}</h1>
      <p className="not-forecast">{t.notForecast}</p>
      <div className="choose">
        <ProvinceBox t={t} provinces={provinces} province={province} onChoose={onProvince} />
        <DistancePicker t={t} km={km} disabled={!province} onChange={onKm} />
      </div>
      <p className="summary" role="status">
        {status === 'loading' && t.loading}
        {result && <>{before}<strong>{strong}</strong>{after}</>}
      </p>
      {result && n < 10 && (
        <div className="quiet">
          <p>{t.quiet}</p>
          {wider && <button type="button" className="button" onClick={widen}>{t.widen(wider)}</button>}
        </div>
      )}
    </section>
  );
}
