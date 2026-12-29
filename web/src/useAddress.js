import { useCallback, useEffect, useState } from 'react';
import { readAddress, writeAddress } from './lib/address.js';

// The address is the memory of the choices, so links can be shared and "back" works.
export function useAddress() {
  const [address, setAddress] = useState(() => readAddress(window.location.search));

  useEffect(() => {
    const back = () => setAddress(readAddress(window.location.search));
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, []);

  // A new history entry for each new choice of the reader.
  const change = useCallback((part) => {
    const current = readAddress(window.location.search);
    const next = { ...current, ...part };
    if (writeAddress(next) === writeAddress(current)) return;
    window.history.pushState(null, '', writeAddress(next));
    setAddress(next);
  }, []);

  return [address, change];
}
