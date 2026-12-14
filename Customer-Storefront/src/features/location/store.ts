import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { LOCAL_STORAGE_KEYS } from '@/config/storage-keys';

export interface UserLocation {
  lat: number;
  lng: number;
  city: string;
  country: string;
  /** Delivery search radius in km. */
  range: number;
}

/** First-visit default, same as the Angular LocationService. */
export const DEFAULT_LOCATION: UserLocation = {
  lat: 28.6139,
  lng: 77.209,
  range: 25,
  city: 'New Delhi',
  country: 'India',
};

interface LocationState {
  location: UserLocation;
  /** True once the saved location has been read from localStorage. */
  hydrated: boolean;
  setLocation: (location: UserLocation) => void;
}

function isUsableLocation(value: Partial<UserLocation> | undefined): value is UserLocation {
  return (
    !!value &&
    typeof value.lat === 'number' &&
    typeof value.lng === 'number' &&
    Math.abs(value.lat) <= 90 &&
    Math.abs(value.lng) <= 180 &&
    typeof value.city === 'string' &&
    value.city.trim() !== '' &&
    typeof value.country === 'string'
  );
}

export const useLocationStore = create<LocationState>()(
  persist(
    (set) => ({
      location: DEFAULT_LOCATION,
      hydrated: false,
      setLocation: (location) => set({ location }),
    }),
    {
      name: LOCAL_STORAGE_KEYS.location,
      partialize: (state) => ({ location: state.location }),
      // A saved location must have usable map coordinates and a city, otherwise the
      // header city and the map pin could disagree; fall back to the default for both.
      merge: (persisted, current) => {
        const saved = (persisted as { location?: Partial<UserLocation> } | undefined)?.location;
        return { ...current, location: isUsableLocation(saved) ? { ...DEFAULT_LOCATION, ...saved } : DEFAULT_LOCATION };
      },
      // Rehydrated by <LocationBootstrap> after mount to keep SSR output stable.
      skipHydration: true,
      onRehydrateStorage: () => () => useLocationStore.setState({ hydrated: true }),
    },
  ),
);

/**
 * The saved location, or `null` until it has been loaded. Location-dependent
 * queries wait for it so they don't fetch twice (default, then saved).
 */
export function useReadyLocation() {
  const location = useLocationStore((state) => state.location);
  const hydrated = useLocationStore((state) => state.hydrated);
  return hydrated ? location : null;
}

/** The API's `country-id` header: 1 = India, 2 = everyone else (Panama). */
export function countryIdFor(country: string) {
  return country === 'India' ? 1 : 2;
}
