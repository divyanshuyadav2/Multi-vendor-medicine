import { RouteParams } from "@/shared/routing/RouteParams";
import { StaffForm } from "@/features/staff/StaffForm";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <RouteParams params={params}>{({ id }) => <StaffForm staffId={Number(id)} />}</RouteParams>
  );
}
