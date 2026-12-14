import { RouteParams } from "@/shared/routing/RouteParams";
import { AttributeProductsPage } from "@/features/attributes/AttributeProductsPage";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <RouteParams params={params}>
      {({ id }) => <AttributeProductsPage attributeId={Number(id)} />}
    </RouteParams>
  );
}
