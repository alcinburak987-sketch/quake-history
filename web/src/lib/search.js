// "Düzce", "duzce" and "DÜZCE" all become "duzce".
export function plain(name) {
  return name.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

// Names that start with the letters come first, then names that only contain them.
export function searchProvinces(provinces, text) {
  const key = plain(text);
  const starts = provinces.filter((p) => p.key.startsWith(key));
  const contains = provinces.filter((p) => !p.key.startsWith(key) && p.key.includes(key));
  return [...starts, ...contains];
}
