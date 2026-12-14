import type { Metadata } from 'next';
import { PrivacyPolicyView } from '@/features/legal/legal-pages';

export const metadata: Metadata = { title: 'Privacy Policy', description: 'How CureMedz collects, uses and protects your personal data.' };

/** /privacy-policy (public) */
export default function Page() {
  return <PrivacyPolicyView />;
}
