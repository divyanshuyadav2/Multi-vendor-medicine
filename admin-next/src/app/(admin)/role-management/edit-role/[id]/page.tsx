import { RouteParams } from "@/shared/routing/RouteParams";
import { RoleForm } from "@/features/roles/RoleForm";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return <RouteParams params={params}>{({ id }) => <RoleForm roleId={Number(id)} />}</RouteParams>;
}
