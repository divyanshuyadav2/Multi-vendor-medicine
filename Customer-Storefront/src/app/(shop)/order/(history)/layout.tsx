import { OrdersShell } from '@/features/orders/components/orders-shell';

/** /order/* tabs (signed-in only, see proxy): account left bar + "My Orders" card. */
export default function OrdersLayout({ children }: { children: React.ReactNode }) {
  return <OrdersShell>{children}</OrdersShell>;
}
