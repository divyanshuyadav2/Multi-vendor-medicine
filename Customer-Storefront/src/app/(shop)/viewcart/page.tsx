import type { Metadata } from 'next';
import { CartView } from '@/features/cart/views/cart-view';

export const metadata: Metadata = { title: 'Cart', robots: { index: false } };

/** /viewcart — open to guests (their cart is kept by the guest cart id). */
export default function CartPage() {
  return <CartView />;
}
