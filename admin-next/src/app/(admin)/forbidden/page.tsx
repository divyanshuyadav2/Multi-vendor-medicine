import { AccessDenied } from "@/shared/layout/AccessDenied";

/** What a page request gets when the server decided the role cannot open the page (see `proxy.ts`). It sits inside the
 *  panel, so the menu is there to go somewhere else. */
export default function ForbiddenPage() {
  return <AccessDenied />;
}
