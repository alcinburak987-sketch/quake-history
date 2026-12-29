import { useState } from 'react';
import { FIRST_YEAR, placeNames, yearPosition } from '../lib/chart.js';
import { COUNT_FROM_YEAR } from '../lib/select.js';
import { useWidth } from '../useWidth.js';

const BASE_MAG = 3;    // lines start here, so magnitude 4 is still a visible line
const TOP_MAG = 8;

// One vertical line per earthquake, from 1904 to today.
export default function Timeline({ format, result, picked, label, onPick }) {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState(null);
  const { near, strongest, lastYear } = result;

  const height = width < 600 ? 210 : 290;
  const floor = height - 26;
  const atYear = (year) => ((year - FIRST_YEAR) / (lastYear + 1 - FIRST_YEAR)) * width;
  const x = (q) => atYear(yearPosition(q));
  const y = (mag) => floor - ((mag - BASE_MAG) / (TOP_MAG - BASE_MAG)) * (floor - 26);
  const split = atYear(COUNT_FROM_YEAR);
  const chosen = picked && near.find((q) => q.id === picked.id);
  const hovered = hover && near.includes(hover) ? hover : null;

  const big = strongest.filter((q) => q.mag >= 5 || near.length < 10).slice(0, 3);
  const names = placeNames(chosen ? [chosen, ...big] : big, { x, y, width, floor });
  const ticks = width < 600
    ? [1904, 1940, 1973, 2000, lastYear]
    : [1904, 1920, 1940, 1960, 1973, 1980, 1990, 2000, 2010, 2020];
  const density = near.length > 700 ? ' many' : near.length < 200 ? ' few' : '';

  // The earthquake whose line is closest to the pointer.
  function nearest(event) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const mx = event.clientX - bounds.left;
    const my = event.clientY - bounds.top;
    let best = null;
    let bestScore = Infinity;
    near.forEach((q) => {
      const dx = Math.abs(x(q) - mx);
      if (dx > 14) return;
      const score = dx * 3 + Math.max(y(q.mag) - my, 0) + Math.abs(y(q.mag) - my) * 0.25;
      if (score < bestScore) { bestScore = score; best = q; }
    });
    return best;
  }

  return (
    <div className="strip" ref={ref}>
      {width > 0 && (
        <svg
          viewBox={`0 0 ${width} ${height}`} height={height} role="img" aria-label={label}
          style={{ cursor: hovered ? 'pointer' : 'default' }}
          onPointerMove={(e) => { if (e.pointerType === 'mouse') setHover(nearest(e)); }}
          onPointerLeave={() => setHover(null)}
          onClick={(e) => { const q = nearest(e); if (q) onPick(q); }}
        >
          <rect x="0" y="0" width={split} height={floor} className="s-old" />
          {[4, 5, 6, 7].map((mag) => (
            <g key={mag}>
              <path d={`M0 ${y(mag)}H${width}`} className="s-grid" />
              <text x="6" y={y(mag) - 4} className="s-axis">{mag}</text>
            </g>
          ))}
          <path d={near.map((q) => `M${x(q).toFixed(1)} ${floor}V${y(q.mag).toFixed(1)}`).join('')} className={`s-lines${density}`} />
          <path d={`M0 ${floor}H${width}`} className="s-floor" />
          <path d={`M${split} 0V${floor + 6}`} className="s-split" />
          {ticks.map((year, i) => (
            <text
              key={year} className="s-axis" y={height - 6}
              x={year === lastYear ? width : atYear(year)}
              textAnchor={i === 0 ? 'start' : year === lastYear ? 'end' : 'middle'}
            >
              {year}
            </text>
          ))}
          {chosen && (
            <>
              <path d={`M${x(chosen)} ${floor}V${y(chosen.mag)}`} className="s-picked" />
              <circle cx={x(chosen)} cy={y(chosen.mag)} r="6" className="s-picked-dot" />
            </>
          )}
          {names.map((n) => (
            <text key={n.q.id} x={n.x} y={n.y} textAnchor="middle" className="s-name">{`${n.q.year}: ${format.mag(n.q.mag)}`}</text>
          ))}
          {hovered && <path d={`M${x(hovered)} ${floor}V${y(hovered.mag)}`} className="s-hover" />}
        </svg>
      )}
      {width > 0 && hovered && (
        <div className="tip" style={{ left: Math.min(Math.max(x(hovered), 90), width - 90), top: Math.max(y(hovered.mag) - 44, 0) }}>
          {`${format.mag(hovered.mag)}, ${format.long(hovered.date)}`}
        </div>
      )}
    </div>
  );
}
