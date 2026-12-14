"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

/** Light/dark switching via data-theme. Persisted by next-themes, no flash on load. */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider attribute="data-theme" defaultTheme="light" enableSystem={false}>
      {children}
    </NextThemesProvider>
  );
}
