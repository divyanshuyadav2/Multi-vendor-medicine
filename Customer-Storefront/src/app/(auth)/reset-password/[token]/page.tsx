import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Spinner } from '@/components/ui/spinner';
import { ResetPasswordView } from '@/features/auth/views/reset-password-view';

export const metadata: Metadata = { title: 'Reset password', robots: { index: false } };

async function ResetPasswordContent({ params }: Pick<PageProps<'/reset-password/[token]'>, 'params'>) {
  const { token } = await params;
  return <ResetPasswordView token={token} />;
}

export default function ResetPasswordPage({ params }: PageProps<'/reset-password/[token]'>) {
  return (
    <Suspense fallback={<Spinner className="mt-20 size-8 text-brand-orange" />}>
      <ResetPasswordContent params={params} />
    </Suspense>
  );
}
