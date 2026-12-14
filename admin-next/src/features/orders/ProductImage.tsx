"use client";

import { cn } from "@/shared/utils/cn";
import { NO_IMAGE } from "./format";

/** A product's picture with the "no image" picture when there is none or it fails to load. */
export function ProductImage({
  src,
  className,
}: {
  src: string | null | undefined;
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a vendor's uploaded picture, no fixed size
    <img
      src={src || NO_IMAGE}
      alt=""
      onError={(e) => {
        if (!e.currentTarget.src.endsWith(NO_IMAGE)) e.currentTarget.src = NO_IMAGE;
      }}
      className={cn("shrink-0 rounded-md border border-border object-cover", className)}
    />
  );
}
