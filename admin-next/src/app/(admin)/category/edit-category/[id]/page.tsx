import { RouteParams } from "@/shared/routing/RouteParams";
import { CategoryForm } from "@/features/categories/CategoryForm";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <RouteParams params={params}>
      {({ id }) => <CategoryForm categoryId={Number(id)} />}
    </RouteParams>
  );
}
