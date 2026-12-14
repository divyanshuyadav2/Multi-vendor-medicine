import { RouteParams } from "@/shared/routing/RouteParams";
import { CmsForm } from "@/features/cms/CmsForm";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return <RouteParams params={params}>{({ id }) => <CmsForm pageId={Number(id)} />}</RouteParams>;
}
