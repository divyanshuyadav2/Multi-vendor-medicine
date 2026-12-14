import type { LanguageCode } from "./languages";
import { translate } from "./translate";

const ATTRIBUTES = ["placeholder", "title", "aria-label", "alt"] as const;
const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "INPUT", "CODE", "PRE"]);

/**
 * For each node we changed: the text it had (`original`) and the text we put there (`applied`). While the node still
 * holds `applied`, the screen has not changed it, so the original is the source (and English can come back). Anything
 * else is new text from the screen and is the source itself.
 */
interface Seen {
  original: string;
  applied: string;
}
const texts = new WeakMap<Text, Seen>();
const attrs = new WeakMap<Element, Map<string, Seen>>();

/** Text inside a `translate="no"` / `.notranslate` element (names, list values the admin chose to keep) is left alone. */
export function isProtected(node: Node): boolean {
  const el = node instanceof Element ? node : node.parentElement;
  return Boolean(el?.closest('[translate="no"], .notranslate'));
}

const skipped = (el: Element | null) =>
  el !== null && (SKIP_TAGS.has(el.tagName) || (el as HTMLElement).isContentEditable === true);

/** The whole trimmed text is looked up; the spaces around it stay. */
function convert(source: string, lang: LanguageCode): string {
  const trimmed = source.trim();
  return !trimmed || lang === "en" ? source : source.replace(trimmed, translate(lang, trimmed));
}

function source(current: string, seen: Seen | undefined): string {
  return seen && current === seen.applied ? seen.original : current;
}

function textNode(node: Text, lang: LanguageCode) {
  const current = node.nodeValue ?? "";
  const from = source(current, texts.get(node));
  const to = convert(from, lang);
  if (to !== current) node.nodeValue = to;
  if (to !== from || texts.has(node)) texts.set(node, { original: from, applied: to });
}

function attributesOf(el: Element, lang: LanguageCode) {
  for (const name of ATTRIBUTES) {
    const current = el.getAttribute(name);
    if (current === null) continue;
    const memo = attrs.get(el) ?? new Map<string, Seen>();
    const from = source(current, memo.get(name));
    const to = convert(from, lang);
    if (to !== current) el.setAttribute(name, to);
    if (to !== from || memo.has(name)) {
      memo.set(name, { original: from, applied: to });
      attrs.set(el, memo);
    }
  }
}

/** Translates (or, for English, restores) everything under a node. */
export function translateTree(root: Node, lang: LanguageCode): void {
  if (root instanceof Text) {
    if (!skipped(root.parentElement) && !isProtected(root)) textNode(root, lang);
    return;
  }
  if (!(root instanceof Element) && !(root instanceof Document)) return;
  if (root instanceof Element) {
    if (isProtected(root)) return;
    attributesOf(root, lang); // a field's placeholder is translated, though its typed text never is
  }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n instanceof Text) {
      if (!skipped(n.parentElement) && !isProtected(n)) textNode(n, lang);
    } else if (n instanceof Element && !isProtected(n)) {
      attributesOf(n, lang);
    }
  }
}
