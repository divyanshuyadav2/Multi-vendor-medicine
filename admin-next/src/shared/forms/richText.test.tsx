import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RichTextView } from "@/shared/ui/RichTextView";
import { toEditorHtml, visibleText } from "@/shared/utils/htmlText";
import { requiredRichText } from "./richTextSchema";

describe("requiredRichText", () => {
  const rule = requiredRichText("Description", { max: 10 });
  const problem = (html: string) => {
    const r = rule.safeParse(html);
    return r.success ? "" : r.error.issues[0].message;
  };

  it("needs something that shows: an empty editor and blank paragraphs do not count", () => {
    expect(problem("")).toBe("Description is required");
    expect(problem("<p></p>")).toBe("Description is required");
    expect(problem("<p>&nbsp;</p>")).toBe("Description is required");
    expect(problem("<p>Hello</p>")).toBe("");
  });

  it("counts the words that show, not the tags", () => {
    expect(problem("<p><strong>0123456789</strong></p>")).toBe(""); // exactly 10 visible characters
    expect(problem("<p>01234567890</p>")).toBe("Only 10 characters allowed");
  });

  it("accepts a picture alone as content", () => {
    expect(problem('<p><img src="https://a/b.png"></p>')).toBe("");
  });
});

describe("text saved before the editor existed", () => {
  it("opens as paragraphs, one for each line, with markup characters escaped", () => {
    expect(toEditorHtml("first\nsecond")).toBe("<p>first</p><p>second</p>");
    expect(toEditorHtml("a < b & c")).toBe("<p>a &lt; b &amp; c</p>");
    expect(toEditorHtml("<p>already html</p>")).toBe("<p>already html</p>");
    expect(toEditorHtml("")).toBe("");
    expect(visibleText("<p>Hi <b>there</b></p>")).toBe("Hi there");
  });
});

describe("RichTextView", () => {
  it("shows the formatting but never a script, a handler or a style", () => {
    const { container } = render(
      <RichTextView
        html={
          '<p style="color:red" onclick="x()">Hello <strong>world</strong></p><script>alert(1)</script><img src="x" onerror="y()">'
        }
      />,
    );
    expect(screen.getByText("world").tagName).toBe("STRONG");
    expect(container.querySelector("script")).toBeNull();
    expect(container.innerHTML).not.toMatch(/onclick|onerror|style=/);
  });

  it("shows nothing for an empty value", () => {
    const { container } = render(<RichTextView html={null} />);
    expect(container.innerHTML).toBe("");
  });
});
