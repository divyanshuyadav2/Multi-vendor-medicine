import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Spinner } from '@/components/ui/spinner';
import { VerifyEmailView } from '@/features/auth/views/verify-email-view';

export const metadata: Metadata = { title: 'Verify email', robots: { index: false } };

async function VerifyEmailContent({ params }: Pick<PageProps<'/verify-email/[token]'>, 'params'>) {
  const { token } = await params;
  return <VerifyEmailView token={token} />;
}

export default function VerifyEmailPage({ params }: PageProps<'/verify-email/[token]'>) {
  return (
    <Suspense fallback={<Spinner className="mt-20 size-8 text-brand-orange" />}>
      <VerifyEmailContent params={params} />
    </Suspense>
  );
}
