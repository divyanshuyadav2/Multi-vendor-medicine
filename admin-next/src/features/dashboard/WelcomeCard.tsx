"use client";

import { User } from "lucide-react";
import { useSessionStore } from "@/core/auth";
import { Card } from "@/shared/ui/Card";

const title = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const roleName = (type: string) => title(type.replace("_", " "));

/** Who is signed in (Angular dashboard "Welcome Back" card). */
export function WelcomeCard() {
  const user = useSessionStore((s) => s.user);
  if (!user) return null;
  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between bg-primary/10">
        <div className="p-4 text-primary">
          <h2 className="text-base font-semibold">Welcome Back !</h2>
          <p>Curemedz Dashboard</p>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- a fixed picture from /public */}
        <img src="/images/profile-img.png" alt="" className="h-24 self-end" />
      </div>
      <div className="px-5 pb-5 text-center">
        <span className="mx-auto mt-5 mb-3 flex size-20 items-center justify-center rounded-full bg-surface-muted">
          <User className="size-10" aria-hidden />
        </span>
        <p className="text-lg font-semibold text-heading">
          {title(user.first_name)} {title(user.last_name)}{" "}
          <span className="text-highlight">({roleName(user.user_type)})</span>
        </p>
        <p className="text-muted">{user.email}</p>
      </div>
    </Card>
  );
}
