"use client";

import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { useTranslateNode } from "@/core/i18n";
import { cn } from "@/shared/utils/cn";

/** One button. Variants map to semantic tokens, so new colors never need new components. */
export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-foreground hover:bg-primary/90",
        /** The old admin's `btn btn-primary`: solid navy. */
        navy: "bg-[#153450] text-white hover:bg-[#153450]/90",
        secondary: "bg-secondary text-white hover:bg-secondary/90",
        success: "bg-success text-white hover:bg-success/90",
        danger: "bg-danger text-white hover:bg-danger/90",
        warning: "bg-warning text-heading hover:bg-warning/90",
        outline: "border border-input bg-surface text-foreground hover:bg-surface-muted",
        ghost: "text-foreground hover:bg-surface-muted",
        "outline-primary":
          "border border-primary bg-surface text-primary hover:bg-primary hover:text-primary-foreground",
        "outline-success":
          "border border-success bg-surface text-success hover:bg-success hover:text-white",
      },
      size: { sm: "h-8 px-3 text-xs", md: "h-10 px-4", lg: "h-12 px-6 text-base" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export function Button({ className, variant, size, asChild, children, ...props }: ButtonProps) {
  const tn = useTranslateNode();
  const Comp = asChild ? Slot : "button";
  // text inside a button (also next to an icon) is translated; anything else (a link for `asChild`) is left as it is
  const text = Array.isArray(children) ? children.map((c) => tn(c)) : tn(children);
  return (
    <Comp className={cn(buttonVariants({ variant, size }), className)} {...props}>
      {asChild ? children : text}
    </Comp>
  );
}
