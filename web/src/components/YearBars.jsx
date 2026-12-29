import { useState } from 'react';
import { niceTop } from '../lib/chart.js';
import { isShortcut } from '../lib/keys.js';
import { COUNT_FROM_YEAR } from '../lib/select.js';
import { useWidth } from '../useWidth.js';

const HEIGHT = 190;
const FLOOR = HEIGHT - 26;
const HEAD = 22;

// One bar per year. Pointer, tap or arrow keys show the number of one year.
export default function YearBars({ t, format, years, total }) {
  const [ref, width] = useWidth();
  const [at, setAt] = useState(-1);
  const max = Math.max(...years.map((v) => v.n));
  const top = niceTop(max);
  const slot = width / years.length;
  const bar = Math.max(Math.min(slot - (slot > 5 ? 2 : 1), 24), 1);
  const y = (n) => FLOOR - (n / top) * (FLOOR - HEAD);
  const peak = years.findIndex((v) => v.n === max);
  const chosen = years[at];

  const from = (event) => {
    const left = event.currentTarget.getBoundingClientRect().left;
    return Math.min(Math.max(Math.floor((event.clientX - left) / slot), 0), years.length - 1);
  };
  function key(event) {
    if (isShortcut(event)) return;
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    const next = step
      ? (at < 0 ? peak : Math.min(Math.max(at + step, 0), years.length - 1))
      : { Home: 0, End: years.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setAt(next);
  }

  return (
    <>
      <p className="readout" aria-live="polite">
        {chosen ? t.yearValue(chosen.year, format.whole(chosen.n)) : t.yearsTotal(format.whole(total))}
      </p>
      <div className="bars" ref={ref} tabIndex="0" role="group" aria-label={t.yearsLabel} onKeyDown={key} onBlur={() => setAt(-1)}>
        {width > 0 && (
          <svg
            viewBox={`0 0 ${width} ${HEIGHT}`} height={HEIGHT} aria-hidden="true"
            onPointerMove={(e) => setAt(from(e))} onClick={(e) => setAt(from(e))}
            onPointerLeave={(e) => { if (e.pointerType === 'mouse') setAt(-1); }}
          >
            {[top / 2, top].map((n) => (
              <g key={n}>
                <path d={`M0 ${y(n)}H${width}`} className="s-grid" />
                <text x="6" y={y(n) - 4} className="s-axis">{n}</text>
              </g>
            ))}
            {years.map((v, i) => {
              if (!v.n) return null;
              const high = FLOOR - y(v.n);
              const r = Math.min(2, bar / 2, high);
              const left = i * slot + (slot - bar) / 2;
              return <path key={v.year} className="s-bar" d={`M${left} ${FLOOR}v${-(high - r)}q0 ${-r} ${r} ${-r}h${bar - 2 * r}q${r} 0 ${r} ${r}v${high - r}z`} />;
            })}
            <path d={`M0 ${FLOOR}H${width}`} className="s-floor" />
            <text x={Math.min(Math.max((peak + 0.5) * slot, 12), width - 12)} y={y(max) - 5} className="s-name" textAnchor="middle">{max}</text>
            {[1973, 1980, 1990, 2000, 2010, 2020].map((year, i) => (
              <text key={year} x={(year - COUNT_FROM_YEAR + (i ? 0.5 : 0)) * slot} y={HEIGHT - 6} className="s-axis" textAnchor={i ? 'middle' : 'start'}>{year}</text>
            ))}
            {chosen && <rect className="s-year" x={at * slot} y={HEAD - 4} width={Math.max(slot, 3)} height={FLOOR - HEAD + 4} />}
          </svg>
        )}
      </div>
    </>
  );
}
