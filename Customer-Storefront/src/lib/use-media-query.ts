'use client';

import { useCallback, useSyncExternalStore } from 'react';

/** A mouse or trackpad (hover effects make no sense on touch screens). */
export const HOVER_QUERY = '(hover: hover) and (pointer: fine)';

/** Live result of a CSS media query; `false` on the server and during hydration. */
export function useMediaQuery(query: string) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}
