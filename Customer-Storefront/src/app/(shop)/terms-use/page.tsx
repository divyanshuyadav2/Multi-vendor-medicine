import type { Metadata } from 'next';
import { TermsOfUseView } from '@/features/legal/legal-pages';

export const metadata: Metadata = { title: 'Terms of Use' };

/** /terms-use (public) */
export default function Page() {
  return <TermsOfUseView />;
}
