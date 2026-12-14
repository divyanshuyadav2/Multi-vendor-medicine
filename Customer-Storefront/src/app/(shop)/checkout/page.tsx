import { redirect } from 'next/navigation';
import { ROUTES } from '@/config/routes';

/** Angular's sign-in sent shoppers to /checkout, which had no page; start at the address step. */
export default function CheckoutIndexPage() {
  redirect(ROUTES.checkoutAddress());
}
