'use client';

import { useRouter } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { useLogout } from '@/features/auth/hooks';

/** Logout + redirect to /login, shared by the account drawer and the sidebar. */
export function useSignOut(onDone?: () => void) {
  const router = useRouter();
  const logout = useLogout();

  return {
    signOut: () =>
      logout.mutate(undefined, {
        onSettled: () => {
          onDone?.();
          router.replace(ROUTES.login);
        },
      }),
    pending: logout.isPending,
  };
}
