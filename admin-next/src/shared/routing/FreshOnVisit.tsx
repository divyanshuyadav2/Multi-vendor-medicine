"use client";

import { Fragment, type ReactNode } from "react";
import { useRouter } from "next/navigation";

/**
 * Makes a page start empty every time it is opened.
 *
 * With `cacheComponents` Next keeps a page you left hidden, with everything typed into it, and shows it again as it was.
 * For a create or edit form that means yesterday's half-filled data. `bfcacheId` changes on every fresh visit (a link, a
 * redirect after saving) and stays the same on the browser's Back and Forward buttons, so those still restore the page.
 * It belongs to the route segment this component sits in, so every page has to use it from inside itself.
 */
export function FreshOnVisit({ children }: { children: ReactNode }) {
  const { bfcacheId } = useRouter();
  return <Fragment key={bfcacheId}>{children}</Fragment>;
}
