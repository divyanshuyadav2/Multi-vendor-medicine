"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/shared/ui/Button";
import { Input } from "@/shared/ui/Input";
import { cn } from "@/shared/utils/cn";
import { fetchProductPage, PRODUCT_PAGE } from "./api";
import type { PickedProduct } from "./promoForm";

const NO_IMAGE = "/images/noimage.jpg";
const label = (p: {
  product_name: string | null;
  product_sku: string | null;
  product_id: number;
}) => p.product_name ?? p.product_sku ?? `Product ${p.product_id}`;

/** Search the products you may use and tick the ones the promo code applies to. Picked cards show a tick. Angular loaded every page into a scrolling grid and
 * selected by dragging a rectangle. */
export function ProductPicker({
  value,
  onChange,
  invalid,
}: {
  value: PickedProduct[];
  onChange: (next: PickedProduct[]) => void;
  invalid?: boolean;
}) {
  const [typed, setTyped] = useState("");
  const [keyword, setKeyword] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setKeyword(typed.trim()), 300);
    return () => clearTimeout(timer);
  }, [typed]);

  const pages = useInfiniteQuery({
    queryKey: ["promo-products", keyword],
    queryFn: ({ pageParam, signal }) => fetchProductPage(keyword, pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: (last, all) =>
      all.length * PRODUCT_PAGE < last.total ? all.length + 1 : undefined,
  });
  const products = pages.data?.pages.flatMap((p) => p.products) ?? [];
  const picked = new Set(value.map((p) => p.id));

  const toggle = (id: number, name: string) =>
    onChange(picked.has(id) ? value.filter((p) => p.id !== id) : [...value, { id, label: name }]);

  return (
    <div
      className={cn("space-y-3 rounded-md border p-3", invalid ? "border-danger" : "border-border")}
    >
      <Input
        type="search"
        value={typed}
        onChange={(e) => setTyped(e.target.value)}
        placeholder="Search medicines..."
        aria-label="Search medicines"
        className="w-full"
      />
      <p className="text-right text-sm text-muted">{value.length} selected</p>

      {pages.isError ? (
        <p role="alert" className="text-sm text-danger">
          The products could not be loaded.{" "}
          <button type="button" className="underline" onClick={() => void pages.refetch()}>
            Try again
          </button>
        </p>
      ) : pages.isPending ? (
        <p className="text-sm text-muted">Loading medicines…</p>
      ) : products.length === 0 ? (
        <p className="text-sm text-muted">No medicines found.</p>
      ) : (
        <ul className="grid max-h-[40rem] grid-cols-2 gap-4 overflow-y-auto p-1 sm:grid-cols-3 md:grid-cols-6">
          {products.map((p) => {
            const on = picked.has(p.product_id);
            return (
              <li key={p.product_id}>
                <button
                  type="button"
                  aria-pressed={on}
                  aria-label={label(p)}
                  onClick={() => toggle(p.product_id, label(p))}
                  className={cn(
                    "flex h-full min-h-[180px] w-full flex-col rounded-lg border-2 p-2.5 text-center transition",
                    on
                      ? "border-[#28a745] bg-[#f8fff9]"
                      : "border-[#e0e0e0] hover:border-[#007bff] hover:shadow-[0_2px_8px_rgba(0,123,255,0.2)]",
                  )}
                >
                  <span className="relative mb-2 block aspect-square w-full overflow-hidden rounded">
                    {/* eslint-disable-next-line @next/next/no-img-element -- stored pictures come from the API host */}
                    <img
                      src={p.featured_image_url ?? NO_IMAGE}
                      alt=""
                      onError={(e) => {
                        if (!e.currentTarget.src.endsWith(NO_IMAGE)) e.currentTarget.src = NO_IMAGE;
                      }}
                      className="size-full object-cover"
                    />
                    {on && (
                      <span className="absolute inset-0 flex items-center justify-center bg-[rgba(40,167,69,0.8)]">
                        <Check className="size-5 text-white" aria-hidden />
                      </span>
                    )}
                  </span>
                  <span className="mt-auto flex flex-col">
                    <span
                      className="mb-1 line-clamp-2 min-h-[34px] break-words text-[13px] font-medium leading-[1.3] text-[#333]"
                      title={label(p)}
                    >
                      <strong>Medicine Name - </strong>
                      {label(p)}
                    </span>
                    <span className="mb-0.5 text-[11px] italic text-[#666]">
                      <strong>Product Code - </strong>
                      {p.product_sku ?? "N/A"}
                    </span>
                    {p.product_store?.store_name && (
                      <span className="mt-0.5 text-[10px] font-medium text-[#28a745]">
                        <strong>Branch - </strong>
                        {p.product_store.store_name}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {pages.hasNextPage && (
        <Button
          variant="primary"
          size="sm"
          className="bg-[#153450] hover:bg-[#153450]/90"
          onClick={() => void pages.fetchNextPage()}
          disabled={pages.isFetchingNextPage}
        >
          {pages.isFetchingNextPage ? "Loading…" : "Load more"}
        </Button>
      )}
    </div>
  );
}
