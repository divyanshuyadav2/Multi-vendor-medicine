'use client';

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from '@/features/auth/session-provider';
import { useI18n } from '@/i18n/i18n-provider';
import { accountApi } from './api';

export const accountKeys = {
  all: ['account'] as const,
  profile: (userId: string) => [...accountKeys.all, 'profile', userId] as const,
  followedStores: (userId: string, language: string) => [...accountKeys.all, 'followed-stores', userId, language] as const,
};

/** Signed-in user's profile; idle when signed out. */
export function useProfile() {
  const { session } = useSession();
  return useQuery({
    queryKey: accountKeys.profile(session?.userId ?? 'anonymous'),
    queryFn: accountApi.profile,
    enabled: session !== null,
    staleTime: 5 * 60_000,
  });
}

/** Refetches the profile (header avatar, account pages) after an edit. */
export function useRefreshProfile() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: [...accountKeys.all, 'profile'] });
}

export function useProfileActions() {
  const refresh = useRefreshProfile();
  return {
    saveInfo: useMutation({ mutationFn: accountApi.saveProfileInfo, onSuccess: refresh }),
    changeEmail: useMutation({ mutationFn: accountApi.changeEmail }),
    changeMobile: useMutation({
      mutationFn: ({ callingCode, mobile }: { callingCode: string; mobile: string }) => accountApi.changeMobile(callingCode, mobile),
    }),
    verifyEmail: useMutation({ mutationFn: accountApi.verifyEmail, onSuccess: refresh }),
    verifyMobile: useMutation({ mutationFn: accountApi.verifyMobile, onSuccess: refresh }),
    uploadImage: useMutation({
      mutationFn: ({ file, userId }: { file: File; userId?: number }) => accountApi.uploadProfileImage(file, userId),
    }),
  };
}

export function useChangePassword() {
  return useMutation({ mutationFn: accountApi.changePassword });
}

/** "Following" page: stores the user follows, 10 per page with "Load more". */
export function useFollowedStores() {
  const { session } = useSession();
  const { language } = useI18n();
  return useInfiniteQuery({
    queryKey: accountKeys.followedStores(session?.userId ?? '', language),
    queryFn: ({ pageParam }) => accountApi.followedStores(pageParam, language),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    enabled: Boolean(session),
  });
}

export function useToggleFollow() {
  return useMutation({
    mutationFn: ({ storeId, follow }: { storeId: number; follow: boolean }) => accountApi.setFollowing(storeId, follow),
  });
}
