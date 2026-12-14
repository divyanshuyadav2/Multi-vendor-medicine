import type { Metadata } from 'next';
import { MyAddressView } from '@/features/account/views/my-address-view';

export const metadata: Metadata = { title: 'Add Address', robots: { index: false } };

/** /myaccount/add-address — the address list with the add form open. */
export default function Page() {
  return <MyAddressView editing="new" />;
}
