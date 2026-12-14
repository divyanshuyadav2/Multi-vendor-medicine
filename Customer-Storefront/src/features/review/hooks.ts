'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from '@/features/auth/session-provider';
import { uploadStoreDocument } from '@/lib/api/upload';
import { reviewApi } from './api';

export const reviewKeys = {
  all: ['review'] as const,
  permission: (productId: string, userId: string) => [...reviewKeys.all, 'permission', productId, userId] as const,
};

/** Whether the shopper may review the product, the order line and any earlier review. Always fresh. */
export function useReviewPermission(productId: string) {
  const { session } = useSession();
  return useQuery({
    queryKey: reviewKeys.permission(productId, session?.userId ?? ''),
    queryFn: () => reviewApi.permission(productId),
    enabled: Boolean(session),
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
}

export function useSubmitReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: reviewApi.submit,
    // The product page lists reviews. (This page refetches on every visit, so it needs nothing.)
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['product'] }),
  });
}

export function useUploadReviewMedia() {
  return useMutation({ mutationFn: (file: File) => uploadStoreDocument(file) });
}
