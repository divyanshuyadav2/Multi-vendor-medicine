/** The words of some HTML (tags dropped), for a short preview in a table. Runs in the browser only. */
export function htmlToText(html: string, maxLength = 140): string {
  if (typeof DOMParser === "undefined") return "";
  const text = (new DOMParser().parseFromString(html, "text/html").body.textContent ?? "")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > maxLength ? `${text.slice(0, maxLength).trimEnd()}…` : text;
}

/** A page address made from a title: lower case, words joined with underscores (as the old CMS form did). */
export function slugFromTitle(title: string): string {
  return title
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 50);
}

const LOOKS_LIKE_HTML = /<\/?[a-z][\s\S]*?>/i;
const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * What the rich text editor should open with. Text saved before the editor existed (bulk uploads, the old plain
 * text forms) has no tags; its lines become paragraphs so none of them is lost.
 */
export function toEditorHtml(value: string): string {
  if (!value || LOOKS_LIKE_HTML.test(value)) return value;
  return value
    .split(/\r?\n/)
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join("");
}

/** The visible words of some editor HTML, or a marker character when it holds only a picture. */
export function visibleText(html: string): string {
  const text = htmlToText(html, Number.MAX_SAFE_INTEGER);
  return text || (/<img\b/i.test(html) ? "\u{1F5BC}" : "");
}
