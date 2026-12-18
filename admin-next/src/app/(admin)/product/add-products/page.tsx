import { ProductForm } from "@/features/products/ProductForm";
import { FreshOnVisit } from "@/shared/routing/FreshOnVisit";

export default function Page() {
  return (
    <FreshOnVisit>
      <ProductForm />
    </FreshOnVisit>
  );
}
