import { useEffect, useState } from 'react';
import { loadData } from './lib/data.js';

export function useData() {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ status: 'loading', data: null });

  useEffect(() => {
    let current = true;
    setState({ status: 'loading', data: null });
    loadData().then(
      (data) => { if (current) setState({ status: 'ready', data }); },
      () => { if (current) setState({ status: 'error', data: null }); },
    );
    return () => { current = false; };
  }, [attempt]);

  return { ...state, retry: () => setAttempt((n) => n + 1) };
}
