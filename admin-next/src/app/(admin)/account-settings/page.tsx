import { AccountPage } from "@/features/account/AccountPage";
import { FreshOnVisit } from "@/shared/routing/FreshOnVisit";

export default function Page() {
  return (
    <FreshOnVisit>
      <AccountPage />
    </FreshOnVisit>
  );
}
