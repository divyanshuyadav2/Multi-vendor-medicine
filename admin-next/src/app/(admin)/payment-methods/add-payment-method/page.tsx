import { AddPaymentMethodPage } from "@/features/payment-methods/AddPaymentMethodPage";
import { FreshOnVisit } from "@/shared/routing/FreshOnVisit";

export default function Page() {
  return (
    <FreshOnVisit>
      <AddPaymentMethodPage />
    </FreshOnVisit>
  );
}
