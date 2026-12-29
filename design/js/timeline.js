// The time band: one line per earthquake, and the yearly count under the same time axis.
import { COUNT_FROM_YEAR } from './data.js';

const NS = 'http://www.w3.org/2000/svg';
export const FIRST_YEAR = 1904;
const BASE_MAG = 3;      // lines start here, so magnitude 4 is still a visible line
const TOP_MAG = 8;

function make(tag, attrs, parent, words) {
  const el = document.createElementNS(NS, tag);
  Object.entries(attrs || {}).forEach(([k, v]) => el.setAttribute(k, v));
  if (words !== undefined) el.textContent = words;
  if (parent) parent.append(el);
  return el;
}

const yearPart = (q) => {
  const start = Date.UTC(q.year, 0, 1);
  return q.year + Math.min(Math.max((q.date - start) / (Date.UTC(q.year + 1, 0, 1) - start), 0), 0.999);
};

export function drawStrip(box, { near, strongest, lastYear, picked, label, format, onPick, tip }) {
  const w = box.clientWidth; const h = w < 600 ? 210 : 290;
  const floor = h - 26; const head = 26;
  const x = (year) => ((year - FIRST_YEAR) / (lastYear + 1 - FIRST_YEAR)) * w;
  const y = (mag) => floor - ((mag - BASE_MAG) / (TOP_MAG - BASE_MAG)) * (floor - head);
  box.replaceChildren();
  const svg = make('svg', { viewBox: `0 0 ${w} ${h}`, height: h, role: 'img', 'aria-label': label }, box);
  const split = x(COUNT_FROM_YEAR);
  make('rect', { x: 0, y: 0, width: split, height: floor, class: 's-old' }, svg);
  [4, 5, 6, 7].forEach((m) => {
    make('path', { d: `M0 ${y(m)}H${w}`, class: 's-grid' }, svg);
    make('text', { x: 6, y: y(m) - 4, class: 's-axis' }, svg, String(m));
  });
  let d = '';
  near.forEach((q) => { const a = x(yearPart(q)).toFixed(1); d += `M${a} ${floor}V${y(q.mag).toFixed(1)}`; });
  make('path', { d, class: `s-lines${near.length > 700 ? ' many' : near.length < 200 ? ' few' : ''}` }, svg);
  make('path', { d: `M0 ${floor}H${w}`, class: 's-floor' }, svg);
  make('path', { d: `M${split} 0V${floor + 6}`, class: 's-split' }, svg);

  const ticks = w < 600 ? [1904, 1940, 1973, 2000, lastYear] : [1904, 1920, 1940, 1960, 1973, 1980, 1990, 2000, 2010, 2020];
  ticks.forEach((t, i) => {
    const anchor = i === 0 ? 'start' : (t === lastYear ? 'end' : 'middle');
    make('text', { x: t === lastYear ? w : x(t), y: h - 6, class: 's-axis', 'text-anchor': anchor }, svg, String(t));
  });

  const used = [];
  const name = (q, cls) => {
    const words = `${q.year}: ${format.mag(q.mag)}`;
    const wide = 72; const cx = Math.min(Math.max(x(yearPart(q)), wide / 2), w - wide / 2); const cy = y(q.mag) - 7;
    const b = [cx - wide / 2, cy - 15, cx + wide / 2, cy + 3];
    if (used.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) return;
    used.push(b);
    used.push([x(yearPart(q)) - 3, y(q.mag), x(yearPart(q)) + 3, floor]);   // no other name across this line
    make('text', { x: cx, y: cy, class: cls, 'text-anchor': 'middle' }, svg, words);
  };
  const chosen = picked && near.find((q) => q.id === picked.id);
  if (chosen) {
    const a = x(yearPart(chosen));
    make('path', { d: `M${a} ${floor}V${y(chosen.mag)}`, class: 's-picked' }, svg);
    make('circle', { cx: a, cy: y(chosen.mag), r: 6, class: 's-picked-dot' }, svg);
    name(chosen, 's-name is-picked');
  }
  strongest.filter((q) => q.mag >= 5 || near.length < 10).slice(0, 3).forEach((q) => name(q, 's-name'));

  const hover = make('path', { class: 's-hover' }, svg);
  const tipEl = document.createElement('div');
  tipEl.className = 'tip'; tipEl.hidden = true; box.append(tipEl);
  const nearest = (e) => {
    const b = svg.getBoundingClientRect(); const mx = e.clientX - b.left; const my = e.clientY - b.top;
    let best = null; let bd = Infinity;
    near.forEach((q) => {
      const dx = Math.abs(x(yearPart(q)) - mx); if (dx > 14) return;
      const s = dx * 3 + Math.max(y(q.mag) - my, 0) + Math.abs(y(q.mag) - my) * 0.25;
      if (s < bd) { bd = s; best = q; }
    });
    return best;
  };
  svg.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const q = nearest(e);
    svg.style.cursor = q ? 'pointer' : 'default';
    tipEl.hidden = !q;
    hover.setAttribute('d', q ? `M${x(yearPart(q))} ${floor}V${y(q.mag)}` : '');
    if (!q) return;
    tipEl.textContent = tip(q);
    const half = tipEl.offsetWidth / 2;
    tipEl.style.left = `${Math.min(Math.max(x(yearPart(q)), half), w - half)}px`;
    tipEl.style.top = `${Math.max(y(q.mag) - 44, 0)}px`;
  });
  svg.addEventListener('pointerleave', () => { tipEl.hidden = true; hover.setAttribute('d', ''); });
  svg.addEventListener('click', (e) => { const q = nearest(e); if (q) onPick(q); });
}

function ceilNice(n) {
  const steps = [2, 4, 6, 10, 20, 30, 40, 50, 60, 80, 100, 120, 150, 200, 250, 300, 400, 500];
  return steps.find((s) => s >= n) || Math.ceil(n / 100) * 100;
}

export function drawBars(box, { years, label, onYear }) {
  const w = box.clientWidth; const h = 190; const floor = h - 26; const head = 22;
  const max = Math.max(...years.map((y) => y.n));
  const top = ceilNice(max);
  const slot = w / years.length;
  const bar = Math.min(slot - (slot > 5 ? 2 : 1), 24);
  const y = (n) => floor - (n / top) * (floor - head);
  box.replaceChildren();
  box.setAttribute('aria-label', label);
  const svg = make('svg', { viewBox: `0 0 ${w} ${h}`, height: h, 'aria-hidden': 'true' }, box);
  if (max > 0) {
    [top / 2, top].forEach((n) => {
      make('path', { d: `M0 ${y(n)}H${w}`, class: 's-grid' }, svg);
      make('text', { x: 6, y: y(n) - 4, class: 's-axis' }, svg, String(n));
    });
  }
  const peak = years.find((v) => v.n === max);
  years.forEach((v, i) => {
    if (!v.n) return;
    const bh = floor - y(v.n); const r = Math.min(2, bar / 2, bh); const a = i * slot + (slot - bar) / 2;
    make('path', { d: `M${a} ${floor}v${-(bh - r)}q0 ${-r} ${r} ${-r}h${bar - 2 * r}q${r} 0 ${r} ${r}v${bh - r}z`, class: 's-bar' }, svg);
  });
  make('path', { d: `M0 ${floor}H${w}`, class: 's-floor' }, svg);
  if (max > 0) {
    const cx = Math.min(Math.max((years.indexOf(peak) + 0.5) * slot, 12), w - 12);
    make('text', { x: cx, y: y(max) - 5, class: 's-name', 'text-anchor': 'middle' }, svg, String(max));
  }
  [1973, 1980, 1990, 2000, 2010, 2020].forEach((t, i) => {
    make('text', { x: (t - COUNT_FROM_YEAR + (i ? 0.5 : 0)) * slot, y: h - 6, class: 's-axis', 'text-anchor': i ? 'middle' : 'start' }, svg, String(t));
  });
  const mark = make('rect', { y: head - 4, width: Math.max(slot, 3), height: floor - head + 4, class: 's-year', visibility: 'hidden' }, svg);
  let at = -1;
  const go = (i) => {
    at = i;
    if (i < 0) { mark.setAttribute('visibility', 'hidden'); onYear(null); return; }
    mark.setAttribute('x', i * slot); mark.setAttribute('visibility', 'visible'); onYear(years[i]);
  };
  const from = (e) => Math.min(Math.max(Math.floor((e.clientX - svg.getBoundingClientRect().left) / slot), 0), years.length - 1);
  svg.addEventListener('pointermove', (e) => go(from(e)));
  svg.addEventListener('click', (e) => go(from(e)));
  svg.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') go(-1); });
  box.onkeydown = (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (step) { e.preventDefault(); go(at < 0 ? years.indexOf(peak) : Math.min(Math.max(at + step, 0), years.length - 1)); }
    if (e.key === 'Home') { e.preventDefault(); go(0); }
    if (e.key === 'End') { e.preventDefault(); go(years.length - 1); }
  };
  box.onblur = () => go(-1);
}
