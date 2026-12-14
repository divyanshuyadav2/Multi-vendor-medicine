'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useReadyLocation } from '@/features/location/store';
import { useI18n } from '@/i18n/i18n-provider';
import { catalogApi } from './api';
import type { ListingFilters } from './listing';

/** Category lists rarely change; keep them for 10 minutes. */
const CATEGORY_STALE_TIME = 10 * 60_000;

// Names come back translated, so the language is part of every key.
export const catalogKeys = {
  all: ['catalog'] as const,
  headerCategories: (language: string) => [...catalogKeys.all, 'header-categories', language] as const,
  categoryTree: (language: string) => [...catalogKeys.all, 'category-tree', language] as const,
  searchCategories: (language: string) => [...catalogKeys.all, 'search-categories', language] as const,
};

export function useHeaderCategories() {
  const { language } = useI18n();
  return useQuery({
    queryKey: catalogKeys.headerCategories(language),
    queryFn: catalogApi.headerCategories,
    staleTime: CATEGORY_STALE_TIME,
  });
}

export function useCategoryTree({ enabled = true }: { enabled?: boolean } = {}) {
  const { language } = useI18n();
  return useQuery({
    queryKey: catalogKeys.categoryTree(language),
    queryFn: catalogApi.categoryTree,
    staleTime: CATEGORY_STALE_TIME,
    enabled,
  });
}

export function useSearchCategories() {
  const { language } = useI18n();
  return useQuery({
    queryKey: catalogKeys.searchCategories(language),
    queryFn: catalogApi.searchCategories,
    staleTime: CATEGORY_STALE_TIME,
  });
}

export function useCategoryProducts(slug: string, filters: ListingFilters) {
  const { language } = useI18n();
  const location = useReadyLocation();
  return useQuery({
    queryKey: [...catalogKeys.all, 'category', slug, language, location?.lat, location?.lng, filters] as const,
    queryFn: () => catalogApi.categoryProducts(slug, filters, location!),
    enabled: location !== null,
    placeholderData: keepPreviousData,
  });
}

export function useBrowseProducts(slug: string, key: string, filters: ListingFilters) {
  const { language } = useI18n();
  const location = useReadyLocation();
  return useQuery({
    queryKey: [...catalogKeys.all, 'browse', slug, key, language, location?.lat, location?.lng, filters] as const,
    queryFn: () => catalogApi.browseProducts(slug, key, filters, location!),
    enabled: location !== null,
    placeholderData: keepPreviousData,
  });
}
