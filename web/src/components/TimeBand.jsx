import { FIRST_YEAR } from '../lib/chart.js';
import { COUNT_FROM_YEAR } from '../lib/select.js';
import Timeline from './Timeline.jsx';
import YearBars from './YearBars.jsx';
import YearTable from './YearTable.jsx';

// The dark band: one time axis, divided at 1973.
export default function TimeBand({ t, format, province, km, result, picked, onPick }) {
  const old = ((COUNT_FROM_YEAR - FIRST_YEAR) / (result.lastYear + 1 - FIRST_YEAR)) * 100;
  const peak = result.years.reduce((a, b) => (b.n > a.n ? b : a), { n: 0 });
  return (
    <section className="band" aria-labelledby="band-title" style={{ '--old': `${old}%`, '--new': `${100 - old}%` }}>
      <div className="band-in">
        <div className="band-head">
          <h2 id="band-title">{t.bandTitle}</h2>
          <p>{t.bandKey}</p>
        </div>
        <div className="eras">
          <p className="era-old">{t.eraOld}</p>
          <p className="era-new">{t.eraNew}</p>
        </div>
        <Timeline
          format={format} result={result} picked={picked} onPick={onPick}
          label={t.stripLabel(province.name, km, format.whole(result.near.length))}
        />
        <div className="years">
          <div className="years-text">
            <h2>{t.yearsTitle}</h2>
            <p>{t.yearsRule}</p>
            <p>{peak.n ? t.yearsPeak(peak.year, format.whole(peak.n)) : t.yearsNone}</p>
          </div>
          {/* With nothing to count, the sentence on the left is enough. */}
          {peak.n > 0 && (
            <div className="years-chart">
              <YearBars key={`${province.key} ${km}`} t={t} format={format} years={result.years} total={result.countedTotal} />
              <YearTable t={t} format={format} years={result.years} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
