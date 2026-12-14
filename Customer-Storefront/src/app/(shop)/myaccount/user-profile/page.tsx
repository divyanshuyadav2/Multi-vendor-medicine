import type { Metadata } from 'next';
import { UserProfileView } from '@/features/account/views/user-profile-view';

export const metadata: Metadata = { title: 'My Profile', robots: { index: false } };

/** /myaccount/user-profile */
export default function Page() {
  return <UserProfileView />;
}
