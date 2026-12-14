import { describe, expect, it } from "vitest";
import { htmlToText, slugFromTitle } from "@/shared/utils/htmlText";
import { cmsSchema } from "./cmsForm";

const problems = (v: object) => {
  const r = cmsSchema.safeParse(v);
  return r.success ? [] : r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
};

describe("a page address made from the title", () => {
  it("is lower case words joined by underscores, without accents or edge underscores", () => {
    expect(slugFromTitle("About Us")).toBe("about_us");
    expect(slugFromTitle("  Términos y Condiciones! ")).toBe("terminos_y_condiciones");
    expect(slugFromTitle("a".repeat(80))).toHaveLength(50);
    expect(slugFromTitle("???")).toBe("");
  });
});

describe("the CMS form rules", () => {
  const ok = { title: "About", page: "about_us", content: "<p>Hi</p>" };
  it("accepts a page and rejects empty or odd values", () => {
    expect(problems(ok)).toEqual([]);
    expect(problems({ ...ok, title: "", page: "", content: "<p></p>" })).toEqual([
      "title: Title is required",
      "page: Page address is required",
      "content: Content is required",
    ]);
    expect(problems({ ...ok, page: "bad slug" })).toEqual([
      "page: Use only letters, numbers, dashes and underscores",
    ]);
    expect(problems({ ...ok, content: '<p><img src="https://a/b.png"></p>' })).toEqual([]); // a picture is content
  });
});

describe("a text preview of some HTML", () => {
  it("drops the tags, squeezes spaces and cuts long text", () => {
    expect(htmlToText("<h2>Title</h2><p>Some   <b>bold</b> words</p>")).toBe(
      "Title" + "Some bold words",
    );
    expect(htmlToText(`<p>${"word ".repeat(100)}</p>`, 20)).toMatch(/…$/);
    expect(htmlToText("")).toBe("");
  });
});
