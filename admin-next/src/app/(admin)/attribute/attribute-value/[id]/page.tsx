import { RouteParams } from "@/shared/routing/RouteParams";
import { AttributeValuesPage } from "@/features/attributes/AttributeValuesPage";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <RouteParams params={params}>
      {({ id }) => <AttributeValuesPage attributeId={Number(id)} />}
    </RouteParams>
  );
}
