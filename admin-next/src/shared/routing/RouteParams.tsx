import { Suspense, type ReactNode } from "react";
import { Loader } from "@/shared/ui/Loader";

async function Resolved<P>({
  params,
  children,
}: {
  params: Promise<P>;
  children: (params: P) => ReactNode;
}) {
  return children(await params);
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
