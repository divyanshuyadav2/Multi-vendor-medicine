import { z } from "zod";
import { requiredRichText } from "@/shared/forms/richTextSchema";

const text = z.string().trim();

/** What the CMS form holds. The page address is only asked for on a new page (it never changes afterwards). */
export const cmsSchema = z.object({
  title: text.min(1, "Title is required").max(255, "Title is too long"),
  page: text
    .min(1, "Page address is required")
    .max(50, "Page address may have at most 50 characters")
    .refine(
      (v) => v === "" || /^[A-Za-z0-9_-]+$/.test(v),
      "Use only letters, numbers, dashes and underscores",
    ),
  content: requiredRichText("Content"),
});

export type CmsFormValues = z.infer<typeof cmsSchema>;
