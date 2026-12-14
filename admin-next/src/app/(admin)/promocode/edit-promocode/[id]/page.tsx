import { PromoCodeForm } from "@/features/promocode/PromoCodeForm";
import { RouteParams } from "@/shared/routing/RouteParams";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <RouteParams params={params}>{({ id }) => <PromoCodeForm promoId={Number(id)} />}</RouteParams>
  );
}
