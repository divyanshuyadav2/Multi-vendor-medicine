"use client";

import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { useT } from "@/core/i18n";
import { Input } from "@/shared/ui/Input";

/**
 * Keyword search. Angular searched on the input's `change` event (blur or Enter). This also commits
 * automatically after a short pause, and immediately on Enter.
 */
export function SearchBox({
  value,
  onCommit,
  placeholder = "Search",
  debounceMs = 400,
}: {
  value: string;
  onCommit: (keyword: string) => void;
  placeholder?: string;
  debounceMs?: number;
}) {
  const t = useT();
  const [draft, setDraft] = useState(value);
  const [seen, setSeen] = useState(value);
  if (value !== seen) {
    // The URL changed from outside (e.g. filters were cleared): follow it.
    setSeen(value);
    setDraft(value);
  }

  // A pasted tab, leading or doubled spaces would hide every row, so the words are sent with single spaces.
  const clean = draft.split(/\s+/).filter(Boolean).join(" ");

  useEffect(() => {
    if (clean === value) return;
    const timer = setTimeout(() => onCommit(clean), debounceMs);
    return () => clearTimeout(timer);
  }, [clean, value, onCommit, debounceMs]);

  return (
    <form
      role="search"
      className="relative w-full sm:w-64"
      onSubmit={(e) => {
        e.preventDefault();
        if (clean !== value) onCommit(clean);
      }}
    >
      <Search
        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
        aria-hidden
      />
      <Input
        type="search"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder={t(placeholder)}
        aria-label={t(placeholder)}
        className="pl-9"
      />
    </form>
  );
}
