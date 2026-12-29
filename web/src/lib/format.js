import { TIME_ZONE } from './time.js';

export function makeFormat(lang) {
  const locale = lang === 'tr' ? 'tr-TR' : 'en-GB';
  const zone = { timeZone: TIME_ZONE };
  const long = new Intl.DateTimeFormat(locale, { ...zone, day: 'numeric', month: 'long', year: 'numeric' });
  const short = new Intl.DateTimeFormat(locale, { ...zone, day: 'numeric', month: 'short', year: 'numeric' });
  const clock = new Intl.DateTimeFormat(locale, { ...zone, hour: '2-digit', minute: '2-digit', hour12: false });
  const mag = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const whole = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  return {
    long: (d) => long.format(d),
    short: (d) => short.format(d),
    clock: (d) => clock.format(d),
    mag: (n) => mag.format(n),
    whole: (n) => whole.format(n),
    km: (n) => (n < 1 ? `<${whole.format(1)}` : whole.format(n)),
  };
}
