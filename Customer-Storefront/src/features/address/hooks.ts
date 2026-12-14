'use client';

import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from '@/features/auth/session-provider';
import { useI18n } from '@/i18n/i18n-provider';
import { addressApi } from './api';
import type { AddressPayload } from './types';

/** Reference lists (countries, states, banks...) hardly ever change. */
export const REFERENCE_STALE_TIME = 24 * 60 * 60 * 1000;

export const addressKeys = {
  /** Invalidate this to refresh every address list. */
  all: ['addresses'] as const,
  list: (userId: string) => [...addressKeys.all, userId] as const,
};

export const countriesQuery = (language: string) =>
  queryOptions({
    queryKey: ['address-countries', language],
    queryFn: addressApi.countries,
    staleTime: REFERENCE_STALE_TIME,
  });

export const statesQuery = (countryId: string, language: string) =>
  queryOptions({
    queryKey: ['address-states', countryId, language],
    queryFn: () => addressApi.states(countryId),
    staleTime: REFERENCE_STALE_TIME,
    enabled: Boolean(countryId),
  });

/** The signed-in user's saved addresses (disabled when signed out). */
export function useAddresses() {
  const { session } = useSession();
  return useQuery({
    queryKey: addressKeys.list(session?.userId ?? ''),
    queryFn: addressApi.list,
    enabled: Boolean(session),
  });
}

export function useCountries() {
  const { language } = useI18n();
  return useQuery(countriesQuery(language));
}

/** States of a country, with their districts and townships. Idle until a country is chosen. */
export function useStates(countryId: string) {
  const { language } = useI18n();
  return useQuery(statesQuery(countryId, language));
}

function useInvalidateAddresses() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: addressKeys.all });
}

export function useSaveAddress() {
  const onSuccess = useInvalidateAddresses();
  return useMutation({
    mutationFn: ({ id, body }: { id: number | null; body: AddressPayload }) => (id ? addressApi.update(id, body) : addressApi.create(body)),
    onSuccess,
  });
}

export function useRemoveAddress() {
  const onSuccess = useInvalidateAddresses();
  return useMutation({
    mutationFn: (id: number) => addressApi.remove(id),
    onSuccess,
  });
}

export function useMakeDefaultAddress() {
  const onSuccess = useInvalidateAddresses();
  return useMutation({
    mutationFn: (id: number) => addressApi.makeDefault(id),
    onSuccess,
  });
}
