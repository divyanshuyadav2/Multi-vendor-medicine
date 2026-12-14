'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { cartKeys } from '@/features/cart/hooks';
import { clearGuestCartId, getGuestCartId } from '@/features/cart/guest-cart';
import { authApi } from './api';
import type { LoginValues } from './schemas';
import { useSession } from './session-provider';

export function useLogin() {
  const { startSession } = useSession();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ email, password }: LoginValues) => authApi.login({ email, password, unique_id: getGuestCartId() }),
    onSuccess: (response, { remember }) => {
      startSession({
        token: response.access_token,
        userName: `${response.first_name} ${response.last_name}`.trim(),
        remember,
      });
      // The API merged the guest cart into the user's cart.
      clearGuestCartId();
      void queryClient.invalidateQueries({ queryKey: cartKeys.all });
    },
  });
}

/**
 * Signs out on the API, then locally. The local session is cleared even if
 * the API call fails (e.g. token already expired), unlike the Angular app.
 */
export function useLogout() {
  const { endSession } = useSession();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => authApi.logout(),
    onSettled: () => {
      endSession();
      // Drop everything fetched as this user.
      queryClient.clear();
    },
  });
}

export function useSignUp() {
  return useMutation({ mutationFn: authApi.signUp });
}

export function useForgotPassword() {
  return useMutation({ mutationFn: authApi.forgotPassword });
}

export function useVerifyOtp() {
  return useMutation({ mutationFn: authApi.verifyOtp });
}

export function useResendEmailOtp() {
  return useMutation({ mutationFn: authApi.resendEmailOtp });
}

export function useResetPassword() {
  return useMutation({ mutationFn: authApi.resetPassword });
}
