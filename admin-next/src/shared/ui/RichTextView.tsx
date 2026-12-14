"use client";

import DOMPurify from "dompurify";
import { useMemo } from "react";
import { cn } from "@/shared/utils/cn";

/**
 * Shows HTML written in the rich text editor. The server cleans it when it is saved, and it is cleaned again here
 * (old rows were saved as they came), so a script in a description can never run in the admin.
 */
export function RichTextView({
  html,
  className,
}: {
  html: string | null | undefined;
  className?: string;
}) {
  const clean = useMemo(
    () =>
      typeof window === "undefined"
        ? ""
        : DOMPurify.sanitize(html ?? "", { USE_PROFILES: { html: true }, FORBID_ATTR: ["style"] }),
    [html],
  );
  if (!clean) return null;
  return <div className={cn("rich-text", className)} dangerouslySetInnerHTML={{ __html: clean }} />;
}
