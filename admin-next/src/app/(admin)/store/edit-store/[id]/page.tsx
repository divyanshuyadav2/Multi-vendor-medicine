import { RouteParams } from "@/shared/routing/RouteParams";
import { StoreForm } from "@/features/stores/form/StoreForm";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <RouteParams params={params}>{({ id }) => <StoreForm storeId={Number(id)} />}</RouteParams>
  );
}
