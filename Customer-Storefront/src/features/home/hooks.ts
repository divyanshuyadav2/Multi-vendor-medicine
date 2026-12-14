'use client';

import { useQuery } from '@tanstack/react-query';
import { useSession } from '@/features/auth/session-provider';
import { useReadyLocation } from '@/features/location/store';
import { useI18n } from '@/i18n/i18n-provider';
import { homeApi } from './api';

export const homeKeys = {
  all: ['home'] as const,
  products: (language: string, userId: string, lat: number, lng: number) => [...homeKeys.all, 'products', language, userId, lat, lng] as const,
};

/** Product rails near the visitor's saved location. Waits for the location to load. */
export function useHomeProducts() {
  const { language } = useI18n();
  const { session } = useSession();
  const location = useReadyLocation();

  return useQuery({
    queryKey: homeKeys.products(language, session?.userId ?? 'guest', location?.lat ?? 0, location?.lng ?? 0),
    queryFn: () => homeApi.products({ lat: location!.lat, lng: location!.lng, user_id: session?.userId ?? false }),
    enabled: location !== null,
    staleTime: 60_000,
  });
}
