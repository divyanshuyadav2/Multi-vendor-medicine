'use client';

import { useEffect } from 'react';
import { setCountryIdResolver } from '@/lib/api/client';
import { countryIdFor, useLocationStore } from './store';

// Registered at import time so the very first API call already has it.
setCountryIdResolver(() => countryIdFor(useLocationStore.getState().location.country));

/** Loads the saved location from localStorage once the app is mounted. */
export function LocationBootstrap() {
  useEffect(() => {
    void useLocationStore.persist.rehydrate();
  }, []);

  return null;
}
