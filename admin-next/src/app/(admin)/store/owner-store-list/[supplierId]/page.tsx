import { RouteParams } from "@/shared/routing/RouteParams";
import { StoreListPage } from "@/features/stores/StoreListPage";

export default function Page({ params }: { params: Promise<{ supplierId: string }> }) {
  return (
    <RouteParams params={params}>
      {({ supplierId }) => <StoreListPage supplierId={supplierId} />}
    </RouteParams>
  );
}
