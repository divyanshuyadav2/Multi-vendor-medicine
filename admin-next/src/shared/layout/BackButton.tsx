"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/shared/ui/Button";

/** Goes to `href` when known, otherwise back in the browser history (as Angular did). */
export function BackButton({ href }: { href?: string }) {
  const router = useRouter();
  return (
    <Button
      variant="ghost"
      size="sm"
      className="-ml-2 mb-2"
      onClick={() => (href ? router.push(href) : router.back())}
    >
      <ArrowLeft className="size-4" aria-hidden /> Back
    </Button>
  );
}
