import { RouteParams } from "@/shared/routing/RouteParams";
import { SubadminForm } from "@/features/subadmin/SubadminForm";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <RouteParams params={params}>
      {({ id }) => <SubadminForm subadminId={Number(id)} />}
    </RouteParams>
  );
}
