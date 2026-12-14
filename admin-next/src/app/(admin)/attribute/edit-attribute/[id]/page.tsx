import { RouteParams } from "@/shared/routing/RouteParams";
import { AttributeForm } from "@/features/attributes/AttributeForm";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <RouteParams params={params}>
      {({ id }) => <AttributeForm attributeId={Number(id)} />}
    </RouteParams>
  );
}
