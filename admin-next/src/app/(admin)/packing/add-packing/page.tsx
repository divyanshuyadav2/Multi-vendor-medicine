import { TaxonomyListPage } from "@/features/medicine/TaxonomyListPage";
import { FreshOnVisit } from "@/shared/routing/FreshOnVisit";

export default function AddPackingRoute() {
  return (
    <FreshOnVisit>
      <TaxonomyListPage kind="packing" startAdding />
    </FreshOnVisit>
  );
}
