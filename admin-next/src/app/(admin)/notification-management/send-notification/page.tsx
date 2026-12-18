import { SendNotificationPage } from "@/features/notifications/SendNotificationPage";
import { FreshOnVisit } from "@/shared/routing/FreshOnVisit";

export default function Page() {
  return (
    <FreshOnVisit>
      <SendNotificationPage />
    </FreshOnVisit>
  );
}
