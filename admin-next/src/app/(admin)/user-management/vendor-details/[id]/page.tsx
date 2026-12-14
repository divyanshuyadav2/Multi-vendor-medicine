import { RouteParams } from "@/shared/routing/RouteParams";
import { VendorReviewPage } from "@/features/vendors/review/VendorReviewPage";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <RouteParams params={params}>
      {({ id }) => <VendorReviewPage vendorId={Number(id)} />}
    </RouteParams>
  );
}
