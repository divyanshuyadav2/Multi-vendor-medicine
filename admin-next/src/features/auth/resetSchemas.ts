import { z } from "zod";
import { matchPasswords, passwordSchema } from "@/shared/forms/password";

export const emailSchema = z.object({
  email: z.string().trim().min(1, "Email is required").email("Email must be a valid email address"),
});

export const codeSchema = z.object({
  otp: z.string().regex(/^\d{6}$/, "Enter the 6 digit code"),
});

export const newPasswordSchema = z
  .object({
    password: passwordSchema,
    confirm_password: z.string().min(1, "Confirm password is required"),
  })
  .refine(...matchPasswords("password", "confirm_password"));
export type NewPasswordValues = z.infer<typeof newPasswordSchema>;
