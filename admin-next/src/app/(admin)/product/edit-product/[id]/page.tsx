import { RouteParams } from "@/shared/routing/RouteParams";
import { ProductForm } from "@/features/products/ProductForm";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <RouteParams params={params}>{({ id }) => <ProductForm productId={Number(id)} />}</RouteParams>
  );
}
