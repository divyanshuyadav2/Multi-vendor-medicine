import { describe, expect, it } from "vitest";
import { customMailSchema, templateSchema } from "./mailForm";

const problems = (schema: typeof templateSchema | typeof customMailSchema, v: object) => {
  const r = schema.safeParse(v);
  return r.success ? [] : r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
};

describe("mail template rules", () => {
  const ok = {
    title: "Welcome",
    subject: "Hello",
    body: "<p>Hi [first_name]</p>",
    footer: "<p>Bye</p>",
  };
  it("asks for a title, subject, body and footer, and an empty editor does not count", () => {
    expect(problems(templateSchema, ok)).toEqual([]);
    expect(
      problems(templateSchema, {
        title: "",
        subject: " ",
        body: "<p></p>",
        footer: "<p>&nbsp;</p>",
      }),
    ).toEqual([
      "title: Title is required",
      "subject: Subject is required",
      "body: Body is required",
      "footer: Footer is required",
    ]);
  });
  it("a custom mail needs the same without a title", () => {
    expect(
      problems(customMailSchema, { subject: "S", body: "<p>b</p>", footer: "<p>f</p>" }),
    ).toEqual([]);
    expect(problems(customMailSchema, { subject: "", body: "", footer: "" })).toHaveLength(3);
  });
});
