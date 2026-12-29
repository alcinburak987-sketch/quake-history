import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import App from './App.jsx';

// Leaflet needs a real layout, so the map is replaced; no network, no data files.
vi.mock('./map/createQuakeMap.js', () => ({
  createQuakeMap: () => ({
    setProvinces() {}, show() {}, pick() {}, zoom() {}, fitCircle() {}, fitCountry() {}, destroy() {},
  }),
}));

const square = { type: 'Polygon', coordinates: [[[31, 40], [32, 40], [32, 41], [31, 40]]] };
const provinces = {
  features: [['Düzce', 40.8, 31.2], ['Sinop', 42, 35.2]].map(([name, lat, lon]) => (
    { properties: { name, lat, lon }, geometry: square }
  )),
};
const quakes = { rows: [['1999-11-12T16:57Z', 40.76, 31.16, 7.2, null]] };
const serve = () => vi.stubGlobal('fetch', vi.fn(async (path) => (
  { ok: true, json: async () => (path.includes('quakes') ? quakes : provinces) }
)));

beforeEach(() => { window.history.replaceState(null, '', '/?il=yok&km=7'); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('shows the default province for a wrong address, with a dash for unknown depth', async () => {
  serve();
  render(<App />);
  expect(await screen.findByRole('heading', { level: 1, name: 'Düzce çevresinde hangi depremler oldu?' })).toBeTruthy();
  await waitFor(() => expect(window.location.search).toBe('?il=duzce&km=100'));
  expect(screen.getByText('bilinmiyor')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Uzaklığı 200 km yap' })).toBeTruthy();
});

it('puts the choices in the address and follows the back button', async () => {
  serve();
  render(<App />);
  // The buttons are there before the data. The address is corrected after it.
  await waitFor(() => expect(window.location.search).toBe('?il=duzce&km=100'));
  fireEvent.click(screen.getByRole('button', { name: 'English' }));
  expect(window.location.search).toBe('?il=duzce&km=100&dil=en');
  expect(document.documentElement.lang).toBe('en');
  expect(document.title).toBe('Düzce | Quake History');
  fireEvent.click(screen.getByRole('radio', { name: '50 km' }));
  expect(window.location.search).toBe('?il=duzce&km=50&dil=en');
  window.history.replaceState(null, '', '/?il=sinop&km=200');
  fireEvent.popState(window);
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Sinop çevresinde hangi depremler oldu?');
  expect(screen.getByText('kayıtlı deprem yok')).toBeTruthy();
});

it('offers to try again after a failed download', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 500 })));
  render(<App />);
  const retry = await screen.findByRole('button', { name: 'Yeniden dene' });
  serve();
  fireEvent.click(retry);
  expect(await screen.findByRole('heading', { level: 1, name: 'Düzce çevresinde hangi depremler oldu?' })).toBeTruthy();
  expect(screen.queryByRole('alert')).toBeNull();
  expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
});

it('adds no history entry for the choice that is already active', async () => {
  serve();
  render(<App />);
  await waitFor(() => expect(window.location.search).toBe('?il=duzce&km=100'));
  const entries = window.history.length;
  fireEvent.click(screen.getByRole('button', { name: 'Türkçe' }));
  expect(window.history.length).toBe(entries);
  fireEvent.click(screen.getByRole('button', { name: 'English' }));
  expect(window.history.length).toBe(entries + 1);
});

it('selects the name after a choice, so typing again replaces it', async () => {
  serve();
  render(<App />);
  await waitFor(() => expect(window.location.search).toBe('?il=duzce&km=100'));
  const box = screen.getByRole('combobox');
  box.focus();
  fireEvent.change(box, { target: { value: 'sinop' } });
  fireEvent.keyDown(box, { key: 'Enter' });
  await waitFor(() => expect([box.value, box.selectionStart, box.selectionEnd]).toEqual(['Sinop', 0, 5]));
});
