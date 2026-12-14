import { z } from "zod";
import { visibleText } from "@/shared/utils/htmlText";

/**
 * A required rich text field. "Written" means something shows (words or a picture): the editor's empty `<p></p>`
 * does not count. The limit counts the visible characters, not the tags (the old forms counted the raw HTML).
 */
export function requiredRichText(label: string, options: { max?: number } = {}) {
  return z
    .string()
    .refine((html) => visibleText(html).length > 0, `${label} is required`)
    .refine(
      (html) => options.max === undefined || visibleText(html).length <= options.max,
      `Only ${options.max} characters allowed`,
    );
}
