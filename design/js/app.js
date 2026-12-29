import { TEXT } from './text.js';
import { load, select, plain, compass, COUNT_FROM_YEAR } from './data.js';
import { createMap, radius } from './map.js';
import { drawStrip, drawBars, FIRST_YEAR } from './timeline.js';

const $ = (id) => document.getElementById(id);
const PAGE = 20;
const query = new URLSearchParams(location.search);

const state = {
  lang: query.get('dil') === 'en' ? 'en' : 'tr',
  km: ['50', '100', '200'].includes(query.get('km')) ? Number(query.get('km')) : 100,
  province: null,
  picked: null,
  sort: { by: 'date', down: true },
  rows: PAGE,
};
let data = null;
let result = null;
let map = null;
let format = null;

const t = (key, ...values) => {
  const v = TEXT[state.lang][key];
  return typeof v === 'function' ? v(...values) : v;
};

function setFormat() {
  const lang = state.lang === 'tr' ? 'tr-TR' : 'en-GB';
  const zone = { timeZone: 'Europe/Istanbul' };
  const long = new Intl.DateTimeFormat(lang, { ...zone, day: 'numeric', month: 'long', year: 'numeric' });
  const short = new Intl.DateTimeFormat(lang, { ...zone, day: 'numeric', month: 'short', year: 'numeric' });
  const clock = new Intl.DateTimeFormat(lang, { ...zone, hour: '2-digit', minute: '2-digit', hour12: false });
  const mag = new Intl.NumberFormat(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const whole = new Intl.NumberFormat(lang, { maximumFractionDigits: 0 });
  format = {
    long: (d) => long.format(d), short: (d) => short.format(d), clock: (d) => clock.format(d),
    mag: (n) => mag.format(n), whole: (n) => whole.format(n),
    km: (n) => (n < 1 ? `<${whole.format(1)}` : whole.format(n)),
  };
}

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter((c) => c !== null));
  return node;
}

const tip = (q) => `${format.mag(q.mag)}, ${format.long(q.date)}`;

/* ---------- Province box ---------- */
const input = $('province');
const listbox = $('province-list');
let options = [];
let active = -1;

function openList(filter) {
  const key = plain(filter);
  const starts = data.provinces.filter((p) => p.key.startsWith(key));
  const has = data.provinces.filter((p) => !p.key.startsWith(key) && p.key.includes(key));
  options = [...starts, ...has];
  active = options.length && key ? 0 : options.indexOf(state.province);
  listbox.replaceChildren(...options.map((p, i) => {
    const li = el('li', { id: `province-${i}`, textContent: p.name });
    li.setAttribute('role', 'option');
    li.addEventListener('pointerdown', (e) => e.preventDefault());   // keep focus in the box
    li.addEventListener('click', () => choose(p));
    return li;
  }));
  if (!options.length) {
    const none = el('li', { className: 'none', textContent: t('provinceNone') });
    none.setAttribute('role', 'option');
    none.setAttribute('aria-disabled', 'true');
    listbox.append(none);
  }
  listbox.hidden = false;
  input.setAttribute('aria-expanded', 'true');
  markActive();
}

function markActive() {
  options.forEach((p, i) => {
    listbox.children[i].setAttribute('aria-selected', String(i === active));
  });
  if (active >= 0) {
    const li = listbox.children[active];
    input.setAttribute('aria-activedescendant', li.id);
    // Scroll the list only, never the page.
    if (li.offsetTop < listbox.scrollTop) listbox.scrollTop = li.offsetTop;
    const low = li.offsetTop + li.offsetHeight - listbox.clientHeight;
    if (low > listbox.scrollTop) listbox.scrollTop = low;
  } else input.removeAttribute('aria-activedescendant');
}

function closeList() {
  listbox.hidden = true;
  input.setAttribute('aria-expanded', 'false');
  input.removeAttribute('aria-activedescendant');
  input.value = state.province.name;
}

function choose(p) {
  state.province = p;
  closeList();
  update();
}

input.addEventListener('focus', () => input.select());
input.addEventListener('click', () => { if (listbox.hidden) openList(''); });
input.addEventListener('input', () => openList(input.value));
input.addEventListener('blur', () => { if (data) closeList(); });
input.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    if (listbox.hidden) { openList(''); return; }
    if (!options.length) return;
    active = (active + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
    markActive();
  } else if (e.key === 'Enter' && !listbox.hidden) {
    e.preventDefault();
    if (options[active]) choose(options[active]);
  } else if (e.key === 'Escape' && !listbox.hidden) {
    e.preventDefault();
    closeList();
    input.select();
  }
});

/* ---------- Page parts ---------- */
function drawWords() {
  document.documentElement.lang = state.lang;
  document.querySelectorAll('[data-t]').forEach((n) => { n.textContent = t(n.dataset.t); });
  document.querySelectorAll('[data-label]').forEach((n) => {
    n.setAttribute('aria-label', t(n.dataset.label)); n.title = t(n.dataset.label);
  });
  document.querySelectorAll('[data-lang]').forEach((n) => n.setAttribute('aria-pressed', String(n.dataset.lang === state.lang)));
}

function drawSizeKey() {
  const svg = $('size-key');
  svg.setAttribute('aria-label', t('sizeKey'));
  let x = 6;
  svg.innerHTML = [4, 5, 6, 7].map((m) => {
    const r = radius(m);
    const cx = x + Math.max(r, 5);
    x = cx + Math.max(r, 5) + 16;
    return `<circle cx="${cx}" cy="${32 - r}" r="${r}"/><text x="${cx}" y="49" text-anchor="middle">${m}</text>`;
  }).join('');
}

function drawIntro() {
  const n = result.near.length;
  const name = state.province.name;
  $('title').textContent = t('title', name);
  document.title = `${name} | ${t('site')}`;
  input.value = name;
  const [before, strong, after] = t('summary', state.km, n ? format.whole(n) : 0);
  $('summary').replaceChildren(before, el('strong', { textContent: strong }), after);
  $('quiet').hidden = n >= 10;
  const wider = { 50: 100, 100: 200 }[state.km];
  $('widen').hidden = !wider;
  if (wider) { $('widen').textContent = t('widen', wider); $('widen').onclick = () => { setKm(wider); document.querySelector('input[name="km"]:checked').focus(); }; }
}

function quakeButton(q) {
  const b = el('button', { type: 'button' },
    el('span', { className: 'mag', textContent: format.mag(q.mag) }),
    el('span', { className: 'when', textContent: format.long(q.date) }),
    el('span', { className: 'far', textContent: t('kmAway', format.km(q.km)) }));
  b.setAttribute('aria-pressed', String(Boolean(state.picked && state.picked.id === q.id)));
  b.dataset.id = q.id;
  b.addEventListener('click', () => pick(q));
  return b;
}

function drawStrongest() {
  $('strongest').replaceChildren(...result.strongest.map((q) => el('li', {}, quakeButton(q))));
  $('strongest').hidden = !result.near.length;
  $('agency').textContent = t(result.near.length ? 'agencies' : 'listEmpty');
  const box = $('beyond');
  box.replaceChildren(el('p', { textContent: t('beyondIntro') + (result.beyond ? ` ${t('beyondItem')}` : '') }));
  if (result.beyond) box.append(quakeButton(result.beyond));
}

function drawLabel() {
  const q = state.picked;
  const box = $('label');
  box.classList.toggle('is-empty', !q);
  if (!q) { box.replaceChildren(el('p', { textContent: t('labelEmpty') })); return; }
  const p = state.province;
  const order = result.near;   // already in time order
  const i = order.findIndex((o) => o.id === q.id);
  const step = (key, to) => {
    const b = el('button', { type: 'button', textContent: t(key), hidden: i < 0, disabled: !order[to] });
    b.dataset.step = key;
    b.addEventListener('click', () => {
      pick(order[to]);
      const again = box.querySelector(`[data-step="${key}"]`);
      (again.disabled ? box.querySelector('button:not(:disabled):not([hidden])') : again).focus();
    });
    return b;
  };
  const inList = el('button', { type: 'button', textContent: t('showInList'), hidden: i < 0 });
  inList.addEventListener('click', showInList);
  const clear = el('button', { type: 'button', textContent: t('clear') });
  clear.addEventListener('click', () => { pick(null); $('map').focus({ preventScroll: true }); });
  box.replaceChildren(el('div', { className: 'label-text' },
    el('h3', {}, el('span', { className: 'mag', textContent: format.mag(q.mag) }), el('span', { className: 'unit', textContent: t('labelMag') })),
    el('p', { className: 'when', textContent: `${format.long(q.date)}, ${format.clock(q.date)}` }),
    el('p', { textContent: `${t('labelPlace', p.name, format.km(q.km), t('dirs')[compass(p.lat, p.lon, q.lat, q.lon)])}. ${t('labelDepth', format.whole(q.depth))}.` }),
    i < 0 ? el('p', { className: 'outside', textContent: t('labelOutside') }) : null),
    el('div', { className: 'label-buttons' }, step('earlier', i - 1), step('later', i + 1), inList, clear),
  );
}

function drawBand() {
  const old = ((COUNT_FROM_YEAR - FIRST_YEAR) / (result.lastYear + 1 - FIRST_YEAR)) * 100;
  document.documentElement.style.setProperty('--old', `${old}%`);
  document.documentElement.style.setProperty('--new', `${100 - old}%`);
  drawStrip($('strip'), {
    ...result, picked: state.picked, format, tip, onPick: pick,
    label: t('stripLabel', state.province.name, state.km, format.whole(result.near.length)),
  });
}

function drawYears() {
  const top = result.years.reduce((a, b) => (b.n > a.n ? b : a));
  $('years-peak').textContent = top.n ? t('yearsPeak', top.year, format.whole(top.n)) : t('yearsNone');
  document.querySelector('.years-chart').hidden = !top.n;   // the sentence already says there is nothing to draw
  if (!top.n) return;
  const total = () => { $('years-readout').textContent = t('yearsTotal', format.whole(result.countedTotal)); };
  total();
  drawBars($('bars'), {
    years: result.years, label: t('yearsLabel'),
    onYear: (v) => { if (v) $('years-readout').textContent = t('yearValue', v.year, format.whole(v.n)); else total(); },
  });
  const table = el('table', {},
    el('thead', {}, el('tr', {}, el('th', { scope: 'col', textContent: t('colYear') }), el('th', { scope: 'col', textContent: t('colCount') }))),
    el('tbody', {}, ...result.years.map((v) => el('tr', {}, el('td', { textContent: v.year }), el('td', { textContent: format.whole(v.n) })))));
  $('years-table').querySelector('.table-wrap').replaceChildren(table);
}

const sorted = () => {
  const { by, down } = state.sort;
  return [...result.near].sort((a, b) => (a[by] - b[by]) * (down ? -1 : 1) || b.date - a.date);
};

function drawList() {
  const rows = sorted();
  const n = rows.length;
  $('list-title').textContent = n ? t('listTitle', format.whole(n)) : t('listTitleEmpty');
  $('table').hidden = !n;
  $('list-empty').hidden = Boolean(n);
  $('list-note').hidden = !n;
  document.querySelectorAll('th[data-sort]').forEach((th) => {
    const on = th.dataset.sort === state.sort.by;
    if (on) th.setAttribute('aria-sort', state.sort.down ? 'descending' : 'ascending'); else th.removeAttribute('aria-sort');
    th.querySelector('path').setAttribute('d', on ? (state.sort.down ? 'M2 4h8L6 9z' : 'M2 8h8L6 3z') : 'M3 5l3-3 3 3M3 7l3 3 3-3');
    th.querySelector('svg').classList.toggle('on', on);
  });
  $('table').tBodies[0].replaceChildren(...rows.slice(0, state.rows).map((q) => {
    const on = Boolean(state.picked && state.picked.id === q.id);
    // The time tells apart the many earthquakes of one day.
    const b = el('button', { type: 'button' }, format.short(q.date), el('span', { className: 'clock', textContent: ` ${format.clock(q.date)}` }));
    b.setAttribute('aria-pressed', String(on));
    const tr = el('tr', { className: on ? 'is-picked' : '' },
      el('td', {}, b), el('td', { textContent: format.mag(q.mag), className: q.mag >= 6 ? 'strong' : '' }),
      el('td', { textContent: `${format.km(q.km)} km` }), el('td', { textContent: `${format.whole(q.depth)} km` }));
    tr.dataset.id = q.id;
    tr.addEventListener('click', () => pick(q));
    return tr;
  }));
  const left = n - state.rows;
  $('more').hidden = left <= 0;
  if (left > 0) $('more').textContent = t('more', Math.min(PAGE, left), format.whole(left));
}

function markPicked() {
  const id = state.picked ? String(state.picked.id) : null;
  document.querySelectorAll('[data-id]').forEach((n) => {
    const on = n.dataset.id === id;
    if (n.tagName === 'TR') { n.classList.toggle('is-picked', on); n.querySelector('button').setAttribute('aria-pressed', String(on)); } else n.setAttribute('aria-pressed', String(on));
  });
}

/* ---------- The bar that appears when the map is out of view ---------- */
let mapSeen = true;
new IntersectionObserver(([entry]) => { mapSeen = entry.isIntersecting; drawPickedBar(); }, { threshold: 0.25 }).observe($('map'));

function drawPickedBar() {
  const q = state.picked;
  const bar = $('picked');
  bar.hidden = !q || mapSeen;
  document.body.classList.toggle('has-bar', !bar.hidden);
  if (bar.hidden) return;
  bar.querySelector('p').replaceChildren(el('strong', { textContent: format.mag(q.mag) }), ` ${format.long(q.date)}`);
  bar.querySelector('button').textContent = t('showOnMap');
}
$('picked').querySelector('button').addEventListener('click', () => {
  $('map').scrollIntoView({ block: 'center' });
  $('map').focus({ preventScroll: true });
});

function showInList() {
  const place = sorted().findIndex((q) => q.id === state.picked.id);
  if (place >= state.rows) { state.rows = Math.ceil((place + 1) / PAGE) * PAGE; drawList(); }
  const row = document.querySelector(`tr[data-id="${state.picked.id}"]`);
  row.scrollIntoView({ block: 'center' });
  row.querySelector('button').focus({ preventScroll: true });
}

/* ---------- State changes ---------- */
function pick(q) {
  state.picked = q && result.all.find((o) => o.id === q.id);
  map.pick(state.picked);
  drawLabel(); drawBand(); markPicked(); drawPickedBar();
}

function setKm(km) {
  state.km = km;
  document.querySelector(`input[name="km"][value="${km}"]`).checked = true;
  update();
}

function drawAll(refit) {
  map.show({ province: state.province, km: state.km, result, format }, refit);
  $('map').setAttribute('aria-label', t('mapLabel', state.province.name, state.km, format.whole(result.near.length)));
  drawIntro(); drawStrongest(); drawLabel(); drawBand(); drawYears(); drawList(); drawPickedBar(); drawView(map.mode);
}

function update() {
  result = select(data.quakes, state.province, state.km);
  state.picked = null;
  state.rows = PAGE;
  const q = new URLSearchParams({ il: state.province.key, km: state.km });
  if (state.lang === 'en') q.set('dil', 'en');
  history.replaceState(null, '', `?${q}`);
  drawAll(true);
}

function drawView(mode) {
  $('view').textContent = mode === 'circle' ? t('wholeCountry') : t('backToCircle', state.province.name);
}

function setLang(lang) {
  state.lang = lang;
  setFormat(); drawWords(); drawSizeKey();
  const last = data && data.quakes[data.quakes.length - 1].date;
  if (last) $('source').textContent = t('source', format.long(last));
  if (result) {
    const u = new URL(location.href);
    if (lang === 'en') u.searchParams.set('dil', 'en'); else u.searchParams.delete('dil');
    history.replaceState(null, '', u);
    drawAll(false);
  }
}

document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
document.querySelectorAll('input[name="km"]').forEach((r) => r.addEventListener('change', () => setKm(Number(r.value))));
document.querySelectorAll('th[data-sort] button').forEach((b) => b.addEventListener('click', () => {
  const by = b.closest('th').dataset.sort;
  // First click: newest, strongest, but nearest and shallowest.
  state.sort = { by, down: state.sort.by === by ? !state.sort.down : by === 'date' || by === 'mag' };
  state.rows = PAGE;
  drawList();
}));
$('more').addEventListener('click', () => {
  const from = state.rows;
  state.rows += PAGE;
  drawList();
  $('table').tBodies[0].rows[from].querySelector('button').focus({ preventScroll: true });
});
$('zoom-in').addEventListener('click', () => map.zoom(1.5));
$('zoom-out').addEventListener('click', () => map.zoom(1 / 1.5));
$('view').addEventListener('click', () => (map.mode === 'circle' ? map.fitCountry() : map.fitCircle()));
$('retry').addEventListener('click', start);

let bandWidth = 0;
new ResizeObserver(() => {
  const w = $('strip').clientWidth;
  if (!result || w === bandWidth) return;
  bandWidth = w;
  drawBand(); drawYears();
}).observe($('strip'));

async function start() {
  $('main').dataset.state = 'loading';
  $('problem').hidden = true;
  $('summary').textContent = t('loading');
  try {
    // ?state=loading and ?state=error show those two states on purpose, for design review.
    if (query.get('state') === 'loading') return;
    if (query.get('state') === 'error') { query.delete('state'); throw new Error('shown on purpose'); }
    data = await load();
  } catch (error) {
    $('main').dataset.state = 'error';
    $('summary').textContent = '';
    $('problem').hidden = false;
    return;
  }
  $('main').dataset.state = 'ready';
  input.disabled = false;
  document.querySelector('.distance').disabled = false;
  if (!map) {
    map = createMap($('map'), { onQuake: pick, onProvince: choose, tip, onView: drawView });
    map.setProvinces(data.provinces);
  }
  const wanted = plain(query.get('il') || 'duzce');
  state.province = data.provinces.find((p) => p.key === wanted) || data.provinces.find((p) => p.key === 'duzce');
  $('source').textContent = t('source', format.long(data.quakes[data.quakes.length - 1].date));
  setKm(state.km);
}

setLang(state.lang);
start();
