import type { Metadata } from 'next';
import { ShoppingListsView } from '@/features/shopping-lists/views/shopping-lists-view';

export const metadata: Metadata = { title: 'Shopping List', robots: { index: false } };

/** /shopping-list (signed-in only, see proxy). */
export default function Page() {
  return <ShoppingListsView />;
}
