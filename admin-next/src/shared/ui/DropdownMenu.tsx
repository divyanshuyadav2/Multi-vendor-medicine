"use client";

import * as Menu from "@radix-ui/react-dropdown-menu";
import { cn } from "@/shared/utils/cn";

/** Thin styled wrapper over Radix so every dropdown in the app looks and behaves the same. */
export const DropdownMenu = Menu.Root;
export const DropdownMenuTrigger = Menu.Trigger;

export function DropdownMenuContent({ className, ...props }: Menu.DropdownMenuContentProps) {
  return (
    <Menu.Portal>
      <Menu.Content
        align="end"
        sideOffset={8}
        className={cn(
          "z-50 min-w-48 rounded-lg border border-border bg-surface p-1 text-foreground shadow-pop",
          className,
        )}
        {...props}
      />
    </Menu.Portal>
  );
}

export function DropdownMenuItem({ className, ...props }: Menu.DropdownMenuItemProps) {
  return (
    <Menu.Item
      className={cn(
        "flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm outline-none data-[highlighted]:bg-surface-muted",
        className,
      )}
      {...props}
    />
  );
}
