import { RouteParams } from "@/shared/routing/RouteParams";
import { OrderDetailPage } from "@/features/orders/OrderDetailPage";

export default function Page({ params }: { params: Promise<{ orderId: string }> }) {
  return (
    <RouteParams params={params}>
      {({ orderId }) => <OrderDetailPage customOrderId={decodeURIComponent(orderId)} />}
    </RouteParams>
  );
}
