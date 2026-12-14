import { z } from "zod";
import { matchPasswords, passwordSchema, passwordsMatch } from "./password";

const firstError = (value: string) => {
  const r = passwordSchema.safeParse(value);
  return r.success ? null : r.error.issues[0].message;
};

describe("passwordSchema (Angular PasswordStrengthValidator)", () => {
  it("accepts a strong password", () => expect(firstError("Abcdef1!")).toBeNull());
  it("reports the first failing rule, in Angular's order", () => {
    expect(firstError("abcdef1!")).toMatch(/uppercase/);
    expect(firstError("ABCDEF1!")).toMatch(/lowercase/);
    expect(firstError("Abcdefg!")).toMatch(/number/);
    expect(firstError("Ab1!")).toMatch(/at least 8/);
    expect(firstError("Abcdefg1")).toMatch(/special/);
  });
  it("requires a value", () => expect(firstError("")).toBe("Password is required"));
  it("never echoes the typed password in its message", () => {
    expect(firstError("secretpass")).not.toContain("secretpass");
  });
  it("accepts every special character Angular accepted", () => {
    for (const ch of `!@#$%^&*()_+-=[]{};':"\\|,.<>/?`)
      expect(firstError(`Abcdefg1${ch}`)).toBeNull();
  });
});

describe("password confirmation (Angular ConfirmPassword)", () => {
  it("only flags a mismatch once the confirmation has text", () => {
    expect(passwordsMatch("a", "")).toBe(true);
    expect(passwordsMatch("a", "a")).toBe(true);
    expect(passwordsMatch("a", "b")).toBe(false);
  });
  it("works as a zod refinement on the confirmation field", () => {
    const schema = z
      .object({ password: z.string(), confirm_password: z.string() })
      .refine(...matchPasswords("password", "confirm_password"));
    const bad = schema.safeParse({ password: "a", confirm_password: "b" });
    expect(bad.success).toBe(false);
    expect(!bad.success && bad.error.issues[0].path).toEqual(["confirm_password"]);
    expect(schema.safeParse({ password: "a", confirm_password: "a" }).success).toBe(true);
  });
});
