"use client";

import { useTheme } from "next-themes";
import { Toaster as Sonner } from "sonner";

/** Mount once in the root layout. Same placement and timing as the Angular snackbar (top right, 3s, X). */
export function Toaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Sonner
      position="top-right"
      duration={3000}
      closeButton
      richColors
      theme={resolvedTheme === "dark" ? "dark" : "light"}
    />
  );
}
