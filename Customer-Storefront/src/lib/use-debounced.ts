'use client';

import { useEffect, useState } from 'react';

/** `value`, once it has stopped changing for `delay` ms (e.g. a search box that queries the API). */
export function useDebounced<T>(value: T, delay = 400) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(id);
  }, [value, delay]);
  return debounced;
}
