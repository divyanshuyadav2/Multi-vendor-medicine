import { redirect } from 'next/navigation';
import { ROUTES } from '@/config/routes';

/** /order: open the Orders tab. */
export default function Page() {
  redirect(ROUTES.ordersHistory);
}
