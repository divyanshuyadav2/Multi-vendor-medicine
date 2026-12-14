import type { Metadata } from 'next';
import { EditProfileView } from '@/features/account/views/edit-profile-view';

export const metadata: Metadata = { title: 'Edit Profile', robots: { index: false } };

/** /myaccount/edit-profile */
export default function Page() {
  return <EditProfileView />;
}
