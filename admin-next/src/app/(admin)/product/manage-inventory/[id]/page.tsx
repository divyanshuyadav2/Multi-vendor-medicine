import { RouteParams } from "@/shared/routing/RouteParams";
import { InventoryPage } from "@/features/products/InventoryPage";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <RouteParams params={params}>
      {({ id }) => <InventoryPage productId={Number(id)} />}
    </RouteParams>
  );
}
