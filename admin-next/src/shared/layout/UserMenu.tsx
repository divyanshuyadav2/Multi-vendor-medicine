"use client";

import { useT } from "@/core/i18n";
import { ChevronDown, LogOut, Settings } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LOGIN_PATH, logout, useSessionStore } from "@/core/auth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/DropdownMenu";

export function UserMenu() {
  const user = useSessionStore((s) => s.user);
  const router = useRouter();
  const t = useT();
  if (!user) return null;

  const signOut = async () => {
    await logout();
    router.replace(LOGIN_PATH);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex h-10 items-center gap-2 rounded-md px-2 text-header-foreground outline-none hover:bg-surface-muted">
        <span className="max-w-40 truncate">
          {user.first_name} {user.last_name}
        </span>
        <ChevronDown className="size-4" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem asChild>
          <Link href="/account-settings">
            <Settings className="size-4" aria-hidden /> {t("Account Management")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={signOut} className="text-danger">
          <LogOut className="size-4" aria-hidden /> {t("Logout")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
