import { AttributeForm } from "@/features/attributes/AttributeForm";
import { FreshOnVisit } from "@/shared/routing/FreshOnVisit";

export default function Page() {
  return (
    <FreshOnVisit>
      <AttributeForm />
    </FreshOnVisit>
  );
}
