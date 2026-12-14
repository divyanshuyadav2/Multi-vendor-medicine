import { codeSchema, emailSchema, newPasswordSchema } from "./resetSchemas";

const messages = (result: { success: boolean; error?: { issues: { message: string }[] } }) =>
  result.error?.issues.map((i) => i.message) ?? [];

describe("password reset forms", () => {
  it("asks for a valid email", () => {
    expect(emailSchema.safeParse({ email: "a@b.co" }).success).toBe(true);
    expect(messages(emailSchema.safeParse({ email: "" }))).toContain("Email is required");
    expect(messages(emailSchema.safeParse({ email: "nope" }))).toContain(
      "Email must be a valid email address",
    );
  });

  it("takes exactly six digits for the code", () => {
    expect(codeSchema.safeParse({ otp: "123456" }).success).toBe(true);
    for (const bad of ["", "12345", "1234567", "12345a", "123 456"]) {
      expect(codeSchema.safeParse({ otp: bad }).success).toBe(false);
    }
  });

  it("applies the same password rules as everywhere, and the two must match", () => {
    expect(
      newPasswordSchema.safeParse({ password: "Str0ng!pass", confirm_password: "Str0ng!pass" })
        .success,
    ).toBe(true);
    expect(
      messages(newPasswordSchema.safeParse({ password: "weakpass", confirm_password: "weakpass" })),
    ).toContain("Password must contain an uppercase letter");
    expect(
      messages(
        newPasswordSchema.safeParse({ password: "Str0ng!pass", confirm_password: "Other!pass1" }),
      ),
    ).toContain("Passwords do not match");
  });
});
