import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

/**
 * False on the server and during hydration, true afterwards. Use it before
 * rendering cached query data: another part of the page (e.g. the header)
 * may have fetched it before this Suspense boundary hydrated, and the server
 * HTML only had the loading state.
 */
export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
