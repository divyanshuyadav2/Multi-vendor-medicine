"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

/** False while the server renders and during hydration, true after: the saved theme is only known in the browser. */
const useMounted = () =>
  useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  // The label must match the server's HTML on first render (it cannot know the saved theme), so it waits for the browser.
  const next = useMounted() && resolvedTheme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={`Switch to ${next} theme`}
      className="inline-flex size-9 items-center justify-center rounded-md border border-border text-header-foreground hover:bg-surface-muted"
    >
      <Sun className="hidden size-4 [[data-theme=dark]_&]:block" />
      <Moon className="size-4 [[data-theme=dark]_&]:hidden" />
    </button>
  );
}
