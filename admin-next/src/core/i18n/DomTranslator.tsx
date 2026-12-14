"use client";

import { useEffect, useState } from "react";
import { translateTree } from "./domTranslate";
import { useLanguage } from "./I18nProvider";

/**
 * Puts the Spanish text on everything the screens draw, so a page does not need each label wrapped one by one.
 * It looks up whole texts in the dictionary (never guesses), follows the page as it changes, and gives the English
 * text back when the language is switched back. A text with no entry, and anything marked `translate="no"`, stays.
 */
export function DomTranslator() {
  const { lang } = useLanguage();
  const ready = useHydrated();
  useEffect(() => {
    if (!ready) return;
    const root = document.body;
    translateTree(root, lang);
    if (lang === "en") return;
    let queued = false;
    const pending = new Set<Node>();
    const flush = () => {
      queued = false;
      observer.disconnect(); // our own edits must not wake us again
      for (const node of pending) if (node.isConnected) translateTree(node, lang);
      pending.clear();
      observer.observe(root, OPTIONS);
    };
    const observer = new MutationObserver((records) => {
      for (const r of records) {
        if (r.type === "childList") r.addedNodes.forEach((n) => pending.add(n));
        else pending.add(r.target);
      }
      if (!queued) {
        queued = true;
        requestAnimationFrame(flush);
      }
    });
    observer.observe(root, OPTIONS);
    return () => observer.disconnect();
  }, [lang, ready]);
  return null;
}

const OPTIONS: MutationObserverInit = {
  childList: true,
  subtree: true,
  characterData: true,
  attributes: true,
  attributeFilter: ["placeholder", "title", "aria-label", "alt"],
};

/**
 * True once React has finished attaching to the server HTML. Changing the text before that makes React see a page
 * that differs from what it drew ("hydration mismatch"), because parts of the page hydrate later than this
 * component. So the first pass waits for the page to load and the browser to be idle.
 */
function useHydrated(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let timer = 0;
    const start = () => {
      timer = window.setTimeout(() => setReady(true), 300);
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      window.removeEventListener("load", start);
      window.clearTimeout(timer);
    };
  }, []);
  return ready;
}
