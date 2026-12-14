import { z } from "zod";

/** What the Add/Edit Recurrence dialog holds. */
export const recurrenceSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(255, "Title is too long"),
  days: z
    .string()
    .trim()
    .refine((v) => /^\d+$/.test(v) && Number(v) >= 1, "Days is required and must be 1 or more")
    .refine((v) => Number(v) <= 3650, "Days cannot be more than 3650"),
});

export type RecurrenceFormValues = z.infer<typeof recurrenceSchema>;

export const buildRecurrencePayload = (v: RecurrenceFormValues) => ({
  title: v.title.trim(),
  days: Number(v.days),
});
