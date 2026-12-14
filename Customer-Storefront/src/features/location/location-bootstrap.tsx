'use client';

import { useEffect } from 'react';
import { useLocationStore } from './store';

/** Loads the saved location from localStorage once the app is mounted. */
export function LocationBootstrap() {
  useEffect(() => {
    void useLocationStore.persist.rehydrate();
  }, []);

  return null;
}
