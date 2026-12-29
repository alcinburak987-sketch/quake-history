// The choices live in the address, for example ?il=sinop&km=200&dil=en
import { plain } from './search.js';

export const DISTANCES = [50, 100, 200];
export const DEFAULT_PROVINCE = 'duzce';

export function readAddress(search) {
  const query = new URLSearchParams(search);
  const km = Number(query.get('km'));
  return {
    il: plain(query.get('il') || DEFAULT_PROVINCE),
    km: DISTANCES.includes(km) ? km : 100,
    lang: query.get('dil') === 'en' ? 'en' : 'tr',
  };
}

export function writeAddress({ il, km, lang }) {
  const query = new URLSearchParams({ il, km });
  if (lang === 'en') query.set('dil', 'en');
  return `?${query}`;
}
