import type { Metadata } from 'next';
import { SignUpView } from '@/features/auth/views/sign-up-view';

export const metadata: Metadata = { title: 'Sign up' };

export default function SignUpPage() {
  return <SignUpView />;
}
