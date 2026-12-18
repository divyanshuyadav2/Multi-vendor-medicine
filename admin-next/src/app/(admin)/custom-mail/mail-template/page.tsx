import { CustomMailPage } from "@/features/mail/CustomMailPage";
import { FreshOnVisit } from "@/shared/routing/FreshOnVisit";

export default function Page() {
  return (
    <FreshOnVisit>
      <CustomMailPage />
    </FreshOnVisit>
  );
}
