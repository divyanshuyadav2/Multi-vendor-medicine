import { StoreForm } from "@/features/stores/form/StoreForm";
import { FreshOnVisit } from "@/shared/routing/FreshOnVisit";

export default function Page() {
  return (
    <FreshOnVisit>
      <StoreForm />
    </FreshOnVisit>
  );
}
