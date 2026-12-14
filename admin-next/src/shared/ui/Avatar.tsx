"use client";

import { useState } from "react";
import { cn } from "@/shared/utils/cn";

/**
 * A round picture that shows a plain circle when there is no address or the picture does not load (an old file that
 * is no longer on the server). Angular's `onImgError` did the same with a default image.
 */
export function Avatar({
  src,
  className = "size-10",
}: {
  src: string | null | undefined;
  /** The size, as classes (`size-10`). */
  className?: string;
}) {
  // the address that failed, so a new address gets a fresh try
  const [failed, setFailed] = useState<string | null>(null);
  if (!src || failed === src) {
    return (
      <span className={cn("block shrink-0 rounded-full bg-surface-muted", className)} aria-hidden />
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- stored address, no fixed size
    <img
      src={src}
      alt=""
      className={cn("shrink-0 rounded-full object-cover", className)}
      onError={() => setFailed(src)}
    />
  );
}
