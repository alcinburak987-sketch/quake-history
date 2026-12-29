import { radius } from '../map/scale.js';

// One sample circle for each magnitude, side by side.
export default function SizeKey({ label }) {
  let x = 6;
  return (
    <svg className="size-key" role="img" aria-label={label} width="172" height="52">
      {[4, 5, 6, 7].map((mag) => {
        const r = radius(mag);
        const cx = x + Math.max(r, 5);
        x = cx + Math.max(r, 5) + 16;
        return (
          <g key={mag}>
            <circle cx={cx} cy={32 - r} r={r} />
            <text x={cx} y="49" textAnchor="middle">{mag}</text>
          </g>
        );
      })}
    </svg>
  );
}
