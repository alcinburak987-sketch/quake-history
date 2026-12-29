import { sortEvents } from '../lib/select.js';
import Depth from './Depth.jsx';

export const PAGE = 20;

const COLUMNS = [['date', 'colDate'], ['mag', 'colMag'], ['km', 'colKm'], ['depth', 'colDepth']];
const ICONS = { down: 'M2 4h8L6 9z', up: 'M2 8h8L6 3z', off: 'M3 5l3-3 3 3M3 7l3 3 3-3' };

export default function QuakeList({ t, format, events, picked, sort, rows, onSort, onMore, onPick }) {
  const sorted = sortEvents(events, sort);
  const n = sorted.length;
  const left = n - rows;

  function more() {
    onMore();
    requestAnimationFrame(() => document.querySelectorAll('#table tbody button')[rows]?.focus({ preventScroll: true }));
  }

  return (
    <div className="list-main">
      <h2 id="list-title">{n ? t.listTitle(format.whole(n)) : t.listTitleEmpty}</h2>
      {n === 0 && <p>{t.listEmpty}</p>}
      {n > 0 && (
        <>
          <p className="note">{t.listNote}</p>
          <table id="table">
            <thead>
              <tr>
                {COLUMNS.map(([by, label]) => {
                  const on = sort.by === by;
                  return (
                    <th key={by} scope="col" aria-sort={on ? (sort.down ? 'descending' : 'ascending') : undefined}>
                      <button type="button" onClick={() => onSort(by)}>
                        <span>{t[label]}</span>
                        <svg viewBox="0 0 12 12" aria-hidden="true" className={on ? 'on' : undefined}>
                          <path d={on ? ICONS[sort.down ? 'down' : 'up'] : ICONS.off} />
                        </svg>
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {sorted.slice(0, rows).map((q) => {
                const on = picked?.id === q.id;
                return (
                  <tr key={q.id} data-id={q.id} className={on ? 'is-picked' : undefined} onClick={() => onPick(q)}>
                    <td>
                      {/* The time tells apart the many earthquakes of one day. */}
                      <button type="button" aria-pressed={on}>
                        {format.short(q.date)}<span className="clock"> {format.clock(q.date)}</span>
                      </button>
                    </td>
                    <td className={q.mag >= 6 ? 'strong' : undefined}>{format.mag(q.mag)}</td>
                    <td>{format.km(q.km)} km</td>
                    <td><Depth t={t} format={format} depth={q.depth} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      )}
      {left > 0 && (
        <button type="button" className="button" onClick={more}>{t.more(Math.min(PAGE, left), format.whole(left))}</button>
      )}
    </div>
  );
}
