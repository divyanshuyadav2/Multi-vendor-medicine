import { describe, expect, it } from "vitest";
import { groupBySection } from "../comments";
import { sectionsFor, valueOf } from "./sections";

describe("sectionsFor", () => {
  const labels = (country: number, key: string) =>
    sectionsFor(country)
      .find((s) => s.key === key)!
      .groups.flatMap((g) => g.fields.map((f) => f.label));

  it("asks India vendors for an IFSC code and GST and PAN numbers, and Panama vendors for neither", () => {
    expect(labels(1, "bank")).toContain("IFSC Code");
    expect(labels(2, "bank")).not.toContain("IFSC Code");
    expect(labels(1, "tax")).toContain("GST Number");
    expect(labels(2, "tax")).not.toContain("GST Number");
  });

  it("shows the fields of the kind of taxpayer and the mailing address only when it differs", () => {
    const tax = sectionsFor(2).find((s) => s.key === "tax")!;
    const fields = tax.groups.flatMap((g) => g.fields);
    const shown = (data: Record<string, string | boolean>, label: string) =>
      fields.find((f) => f.label === label)!.when?.(data) ?? true;
    expect(shown({ tax_payer: "individual" }, "Full Name")).toBe(true);
    expect(shown({ tax_payer: "legal_entity" }, "Full Name")).toBe(false);
    expect(shown({ mailing_same_as_permanent: true }, "PO Box")).toBe(false);
    expect(shown({ mailing_same_as_permanent: false }, "PO Box")).toBe(true);
  });

  it("joins the dialing code and the number", () => {
    const phone = sectionsFor(2)[0].groups[0].fields.find((f) => f.label === "Phone Number")!;
    expect(valueOf(phone, { calling_code: "+507", mobile: "123" })).toBe("+507 123");
    expect(valueOf(phone, { calling_code: null, mobile: null })).toBeNull();
  });
});

describe("groupBySection", () => {
  it("gathers comments under their part of the application, in order", () => {
    const groups = groupBySection([
      { type: "2", comment: "c" },
      { type: "0", comment: "a" },
      { type: "2", comment: "d" },
    ] as never);
    expect(groups.map(([type, items]) => [type, items.map((i) => i.comment)])).toEqual([
      ["0", ["a"]],
      ["2", ["c", "d"]],
    ]);
  });
});
