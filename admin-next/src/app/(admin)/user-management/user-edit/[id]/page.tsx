import { RouteParams } from "@/shared/routing/RouteParams";
import { CustomerForm } from "@/features/customers/CustomerForm";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <RouteParams params={params}>
      {({ id }) => <CustomerForm customerId={Number(id)} />}
    </RouteParams>
  );
}
