import { cn } from "@/shared/utils/cn";

const BRANDS: Record<string, { label: string; tone: string }> = {
  visa: { label: "VISA", tone: "bg-blue-700 text-white" },
  mastercard: { label: "Mastercard", tone: "bg-orange-500 text-white" },
  amex: { label: "AMEX", tone: "bg-sky-500 text-white" },
  discover: { label: "Discover", tone: "bg-amber-400 text-black" },
  jcb: { label: "JCB", tone: "bg-green-600 text-white" },
  diners: { label: "Diners", tone: "bg-slate-600 text-white" },
  unionpay: { label: "UnionPay", tone: "bg-red-600 text-white" },
};

/** The card's network as a small label (Angular drew each logo as an inline SVG). */
export function CardBrand({ brand }: { brand: string }) {
  const known = BRANDS[brand];
  return (
    <span
      className={cn(
        "inline-block rounded px-2 py-0.5 text-xs font-bold tracking-wide",
        known?.tone ?? "bg-slate-500 text-white",
      )}
    >
      {known?.label ?? (brand || "Card").toUpperCase()}
    </span>
  );
}

export const FUNDING = (funding: string) =>
  `${funding.charAt(0).toUpperCase()}${funding.slice(1)} Card`;
