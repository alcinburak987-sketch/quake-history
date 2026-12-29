import { useEffect, useRef, useState } from 'react';
import { searchProvinces } from '../lib/search.js';

// A text box with a list under it (the ARIA "combobox" pattern).
export default function ProvinceBox({ t, provinces, province, onChoose }) {
  const [text, setText] = useState(null);      // null: the box shows the chosen province
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const options = open ? searchProvinces(provinces, text ?? '') : [];

  // Scrolls the list only, never the page.
  useEffect(() => {
    const list = listRef.current;
    const item = list?.children[active];
    if (!open || !item) return;
    if (item.offsetTop < list.scrollTop) list.scrollTop = item.offsetTop;
    const low = item.offsetTop + item.offsetHeight - list.clientHeight;
    if (low > list.scrollTop) list.scrollTop = low;
  }, [open, active]);

  function show() {
    setOpen(true);
    setActive(provinces.indexOf(province));
  }
  function close() {
    setOpen(false);
    setText(null);
  }
  function choose(p) {
    close();
    onChoose(p);
    // So that the next letters replace the name instead of following it.
    requestAnimationFrame(() => inputRef.current?.select());
  }
  function type(value) {
    setText(value);
    setOpen(true);
    const found = searchProvinces(provinces, value);
    setActive(value && found.length ? 0 : found.indexOf(province));
  }
  function key(event) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) { show(); return; }
      if (!options.length) return;
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((active + step + options.length) % options.length);
    } else if (event.key === 'Enter' && open) {
      event.preventDefault();
      if (options[active]) choose(options[active]);
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      close();
      const input = event.target;
      requestAnimationFrame(() => input.select());
    }
  }

  return (
    <div className="field">
      <label htmlFor="province">{t.province}</label>
      <div className="combo">
        <input
          ref={inputRef} id="province" type="text" role="combobox" autoComplete="off" autoCapitalize="off" spellCheck="false"
          aria-expanded={open} aria-controls="province-list" aria-autocomplete="list"
          aria-activedescendant={open && options[active] ? `province-${active}` : undefined}
          disabled={!province}
          value={text ?? province?.name ?? ''}
          onFocus={(e) => e.target.select()}
          onClick={() => { if (!open) show(); }}
          onChange={(e) => type(e.target.value)}
          onKeyDown={key}
          onBlur={close}
        />
        <svg className="chevron" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.75" />
        </svg>
        <ul id="province-list" role="listbox" ref={listRef} hidden={!open}>
          {options.map((p, i) => (
            <li
              key={p.key} id={`province-${i}`} role="option" aria-selected={i === active}
              onPointerDown={(e) => e.preventDefault()} /* keep focus in the box */
              onClick={() => choose(p)}
            >
              {p.name}
            </li>
          ))}
          {open && !options.length && (
            <li className="none" role="option" aria-disabled="true" aria-selected="false">{t.provinceNone}</li>
          )}
        </ul>
      </div>
    </div>
  );
}
