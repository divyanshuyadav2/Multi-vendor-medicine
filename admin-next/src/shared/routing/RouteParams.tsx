import { Suspense, type ReactNode } from "react";
import { Loader } from "@/shared/ui/Loader";
import { FreshOnVisit } from "./FreshOnVisit";

async function Resolved<P>({
  params,
  children,
}: {
  params: Promise<P>;
  children: (params: P) => ReactNode;
}) {
  return <FreshOnVisit>{children(await params)}</FreshOnVisit>;
}

/**
 * Gives a page the parameters of its address (`/orders/[orderId]`). Reading them is request data, so the production build
 * needs it inside a `Suspense` boundary (it prepares the rest of the page and fills this in per request). Every page with
 * a dynamic segment uses this one wrapper instead of repeating the boundary.
 */
export function RouteParams<P>({
  params,
  children,
}: {
  params: Promise<P>;
  children: (params: P) => ReactNode;
}) {
  return (
    <Suspense fallback={<Loader />}>
      <Resolved params={params}>{children}</Resolved>
    </Suspense>
  );
}
