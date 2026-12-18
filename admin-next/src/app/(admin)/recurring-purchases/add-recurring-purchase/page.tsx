import { RecurringPromoForm } from "@/features/recurring-promos/RecurringPromoForm";
import { FreshOnVisit } from "@/shared/routing/FreshOnVisit";

export default function Page() {
  return (
    <FreshOnVisit>
      <RecurringPromoForm />
    </FreshOnVisit>
  );
}
