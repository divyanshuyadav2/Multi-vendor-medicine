import { Suspense } from 'react';
import type { Metadata } from 'next';
import { MyAddressView } from '@/features/account/views/my-address-view';

export const metadata: Metadata = { title: 'Edit Address', robots: { index: false } };

async function EditAddress({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <MyAddressView editing={Number(id) || 'new'} />;
}

/** /myaccount/edit-address/:id — the address list with that address's form open. */
export default function Page({ params }: PageProps<'/myaccount/edit-address/[id]'>) {
  return (
    <Suspense>
      <EditAddress params={params} />
    </Suspense>
  );
}
