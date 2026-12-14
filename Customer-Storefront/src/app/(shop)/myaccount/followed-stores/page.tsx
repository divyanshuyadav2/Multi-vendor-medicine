import type { Metadata } from 'next';
import { FollowedStoresView } from '@/features/account/views/followed-stores-view';

export const metadata: Metadata = { title: 'Following', robots: { index: false } };

/** /myaccount/followed-stores */
export default function Page() {
  return <FollowedStoresView />;
}
