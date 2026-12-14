import type { Metadata } from 'next';
import { MyAddressView } from '@/features/account/views/my-address-view';

export const metadata: Metadata = { title: 'My Addresses', robots: { index: false } };

/** /myaccount/my-address */
export default function Page() {
  return <MyAddressView />;
}
