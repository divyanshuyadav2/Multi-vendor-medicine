"use client";

import { ChevronDown } from "lucide-react";
import Image from "next/image";
import { useSessionStore } from "@/core/auth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/DropdownMenu";
import { currentCountry, switchableCountries } from "./country";

/** Port of the Angular topbar country dropdown. Switching reloads the page, as Angular did. */
export function CountrySwitcher() {
  const user = useSessionStore((s) => s.user);
  const setCountryId = useSessionStore((s) => s.setCountryId);
  if (!user) return null;

  const current = currentCountry();
  const options = switchableCountries();

  const choose = (id: number) => {
    if (id === current.id) return;
    setCountryId(id);
    window.location.reload();
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex h-10 items-center gap-2 rounded-md px-2 text-header-foreground outline-none hover:bg-surface-muted">
        <Image src={current.flag} alt="" width={26} height={26} className="rounded-full" />
        <span className="hidden sm:inline">{current.name}</span>
        <ChevronDown className="size-4" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {options.map((c) => (
          <DropdownMenuItem key={c.id} onSelect={() => choose(c.id)}>
            <Image src={c.flag} alt="" width={22} height={22} className="rounded-full" />
            {c.name}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
