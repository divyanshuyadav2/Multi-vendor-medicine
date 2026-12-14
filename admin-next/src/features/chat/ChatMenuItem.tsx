"use client";

import { MessageSquare } from "lucide-react";
import { useSessionStore } from "@/core/auth";
import { useLayoutStore } from "@/shared/layout/layoutStore";
import { cn } from "@/shared/utils/cn";
import { chatAllowed } from "./chatLogic";
import { useChatWindow } from "./liveStore";

/** The "Chat" row of the side menu: it opens the chat window instead of going to a page. Hidden for anyone who may
 * not use chat. */
export function ChatMenuItem() {
  const user = useSessionStore((s) => s.user);
  const collapsed = useLayoutStore((s) => s.collapsed);
  const setMobileOpen = useLayoutStore((s) => s.setMobileOpen);
  const setOpen = useChatWindow((s) => s.setOpen);
  if (!chatAllowed(user)) return null;
  return (
    <li>
      <button
        type="button"
        title={collapsed ? "Chat" : undefined}
        onClick={() => {
          setMobileOpen(false);
          setOpen(true);
        }}
        className="group flex w-full items-center gap-3 px-5 py-2.5 text-sm transition-colors hover:text-sidebar-active"
      >
        <MessageSquare
          className="size-[18px] shrink-0 text-sidebar-icon transition-colors group-hover:text-sidebar-active"
          aria-hidden
        />
        <span className={cn(collapsed && "lg:hidden")}>Chat</span>
      </button>
    </li>
  );
}
