import { z } from "zod";
import { requiredRichText } from "@/shared/forms/richTextSchema";

const text = z.string().trim();

export const templateSchema = z.object({
  title: text.min(1, "Title is required").max(255, "Title is too long"),
  subject: text.min(1, "Subject is required").max(255, "Subject is too long"),
  body: requiredRichText("Body"),
  footer: requiredRichText("Footer"),
});

export type TemplateFormValues = z.infer<typeof templateSchema>;

/** A custom mail is a template's fields plus who gets it (checked apart, as "everyone" or a list). */
export const customMailSchema = templateSchema.omit({ title: true });
export type CustomMailFormValues = z.infer<typeof customMailSchema>;
