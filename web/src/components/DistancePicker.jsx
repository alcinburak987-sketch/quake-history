import { DISTANCES } from '../lib/address.js';

const RING_SIZE = { 50: 4, 100: 8, 200: 14 };

export default function DistancePicker({ t, km, disabled, onChange }) {
  return (
    <fieldset className="distance" disabled={disabled}>
      <legend>{t.distance}</legend>
      <div className="rings">
        {DISTANCES.map((value) => (
          <label key={value}>
            <input type="radio" name="km" value={value} checked={km === value} onChange={() => onChange(value)} />
            <svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r={RING_SIZE[value]} /></svg>
            <span>{value} km</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
