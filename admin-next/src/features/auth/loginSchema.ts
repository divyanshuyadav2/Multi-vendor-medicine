import { z } from "zod";

// The words are the old sign-in screen's own.
export const loginSchema = z.object({
  email: z.string().min(1, "Email is required").email("Email must be a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export type LoginValues = z.infer<typeof loginSchema>;
