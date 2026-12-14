import { z } from "zod";

/**
 * Port of Angular `PasswordStrengthValidator`: same rules, same order (upper, lower, number, length,
 * special). One difference: the Angular error text echoed the typed password ("current value ...").
 * These messages never include it.
 */
const SPECIAL_CHARACTER = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/;
export const PASSWORD_MIN_LENGTH = 8;

export const passwordSchema = z
  .string()
  .min(1, "Password is required")
  .superRefine((value, ctx) => {
    const failure = [
      [/[A-Z]/.test(value), "Password must contain an uppercase letter"],
      [/[a-z]/.test(value), "Password must contain a lowercase letter"],
      [/[0-9]/.test(value), "Password must contain a number"],
      [
        value.length >= PASSWORD_MIN_LENGTH,
        `Password must be at least ${PASSWORD_MIN_LENGTH} characters`,
      ],
      [SPECIAL_CHARACTER.test(value), "Password must contain a special character"],
    ].find(([ok]) => !ok);
    if (failure) ctx.addIssue({ code: "custom", message: failure[1] as string });
  });

/**
 * Port of Angular `ConfirmPassword`: a mismatch only counts once the confirmation field has text
 * (an empty confirmation is reported as "required" by its own rule).
 */
export const passwordsMatch = (password: string, confirmation: string) =>
  confirmation === "" || password === confirmation;

/** Usage: `z.object({...}).refine(...matchPasswords("password", "confirm_password"))` */
export const matchPasswords = <P extends string, C extends string>(
  passwordKey: P,
  confirmKey: C,
) => {
  const check = (values: Record<P | C, string>) =>
    passwordsMatch(values[passwordKey], values[confirmKey]);
  const params = { path: [confirmKey as string], message: "Passwords do not match" };
  return [check, params] as [typeof check, typeof params];
};
