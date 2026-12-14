"use client";

import { Maximize, Minimize } from "lucide-react";
import { useEffect, useState } from "react";

export function FullscreenButton() {
  const [active, setActive] = useState(false);

  useEffect(() => {
    const sync = () => setActive(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  const toggle = () =>
    document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen();

  const Icon = active ? Minimize : Maximize;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={active ? "Exit full screen" : "Enter full screen"}
      className="hidden size-9 items-center justify-center rounded-md text-header-foreground hover:bg-surface-muted sm:inline-flex"
    >
      <Icon className="size-4" />
    </button>
  );
}
