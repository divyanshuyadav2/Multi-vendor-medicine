import { RecurringPromoForm } from "@/features/recurring-promos/RecurringPromoForm";
import { RouteParams } from "@/shared/routing/RouteParams";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <RouteParams params={params}>
      {({ id }) => <RecurringPromoForm promoId={Number(id)} />}
    </RouteParams>
  );
}
