"use client";

import { useQuery } from "@tanstack/react-query";
import { Check, Search, Store, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { Button } from "@/shared/ui/Button";
import { cn } from "@/shared/utils/cn";
import { attributeProductsKey } from "@/features/products/api";
import { addProductsToAttribute, searchAssignableProducts, type AssignableProduct } from "./api";

/**
 * "Add Item to list": type to find products, tick as many as you want (the list stays open and the ticked ones stay
 * ticked while you search again), then press Add to List. A product that already has the attribute is greyed with an
 * "Already added" badge and cannot be ticked.
 */
export function AddProductToAttribute({ attributeId }: { attributeId: number }) {
  const [text, setText] = useState("");
  const [typed, setTyped] = useState("");
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<AssignableProduct[]>([]);

  useEffect(() => {
    const timer = setTimeout(() => setTyped(text.trim()), 250);
    return () => clearTimeout(timer);
  }, [text]);

  const found = useQuery({
    queryKey: [attributeProductsKey(attributeId), "search", typed],
    queryFn: ({ signal }) => searchAssignableProducts(attributeId, typed, signal),
    // nothing is asked for, or listed, until something is typed (there can be lakhs of products)
    enabled: open && typed !== "",
  });
  const add = useApiMutation({
    run: addProductsToAttribute,
    refresh: [[attributeProductsKey(attributeId)]],
    onDone: () => {
      setPicked([]);
      setText("");
      setOpen(false);
    },
  });
  const isPicked = (id: number) => picked.some((p) => p.product_id === id);
  const toggle = (p: AssignableProduct) =>
    setPicked((now) =>
      isPicked(p.product_id) ? now.filter((x) => x.product_id !== p.product_id) : [...now, p],
    );

  return (
    <div className="mb-5">
      <label htmlFor="add-item" className="mb-1 block text-sm font-medium text-heading">
        Add Item to list
      </label>
      <div className="flex gap-3">
        <div className="relative flex-1">
          <div
            className={cn(
              "flex min-h-11 flex-wrap items-center gap-1.5 rounded-md border bg-surface py-1 pl-9 pr-3",
              open ? "border-primary" : "border-border",
            )}
          >
            <Search
              className="pointer-events-none absolute left-3 top-3 size-4 text-muted"
              aria-hidden
            />
            {picked.map((p) => (
              <span
                key={p.product_id}
                className="inline-flex max-w-64 items-center gap-1 rounded bg-primary/10 px-2 py-0.5 text-xs text-primary"
              >
                <span className="truncate">{p.product_name}</span>
                <button
                  type="button"
                  aria-label={`Remove ${p.product_name} from the choice`}
                  onClick={() => toggle(p)}
                >
                  <X className="size-3" aria-hidden />
                </button>
              </span>
            ))}
            <input
              id="add-item"
              role="combobox"
              aria-expanded={open}
              aria-controls="add-item-list"
              autoComplete="off"
              placeholder={picked.length ? "Search more..." : "Search a product to add"}
              className="h-8 min-w-40 flex-1 bg-transparent text-sm outline-none"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setOpen(true);
              }}
              onFocus={() => setOpen(true)}
              onBlur={() => setOpen(false)}
              onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
            />
          </div>
          {open && (
            <ul
              id="add-item-list"
              role="listbox"
              aria-multiselectable
              className="absolute z-20 mt-1 max-h-96 w-full overflow-y-auto rounded-md border border-border bg-surface shadow-lg"
            >
              {typed === "" && (
                <li className="p-3 text-sm text-muted">
                  Type a product name, SKU or store to search
                </li>
              )}
              {typed !== "" && (found.isPending || text.trim() !== typed) && (
                <li className="p-3 text-sm text-muted">Loading...</li>
              )}
              {typed !== "" && text.trim() === typed && found.data?.length === 0 && (
                <li className="p-3 text-sm text-muted">No medicine found</li>
              )}
              {(typed === "" ? [] : (found.data ?? [])).map((p) => (
                <li
                  key={p.product_id}
                  role="option"
                  aria-selected={isPicked(p.product_id)}
                  aria-disabled={p.already_added}
                  // mouse down (not click): the input must not lose focus first, or the list closes before the pick
                  onMouseDown={(e) => {
                    e.preventDefault();
                    if (!p.already_added) toggle(p);
                  }}
                  className={cn(
                    "flex items-center gap-3 border-b border-border/60 p-3 last:border-0",
                    p.already_added
                      ? "cursor-not-allowed opacity-60"
                      : "cursor-pointer hover:bg-surface-muted",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-5 shrink-0 items-center justify-center rounded border",
                      isPicked(p.product_id)
                        ? "border-primary bg-primary text-white"
                        : "border-border bg-surface",
                    )}
                    aria-hidden
                  >
                    {isPicked(p.product_id) && <Check className="size-3.5" />}
                  </span>
                  {p.featured_image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element -- stored or remote address, no fixed size
                    <img
                      src={p.featured_image_url}
                      alt=""
                      className="size-12 rounded border border-border object-cover"
                    />
                  ) : (
                    <span className="size-12 rounded border border-border" aria-hidden />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">{p.product_name}</div>
                    <div className="mt-1 flex items-center gap-1 text-xs text-muted">
                      <Store className="size-3" aria-hidden /> {p.product_store?.store_name ?? "-"}
                    </div>
                  </div>
                  {p.already_added && (
                    <span className="rounded-full border border-success/40 bg-success/10 px-2 py-0.5 text-xs font-semibold text-success">
                      ✓ Already added
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
        <Button
          type="button"
          variant="outline"
          className="h-11"
          disabled={picked.length === 0 || add.isPending}
          onClick={() => add.mutate({ attributeId, productIds: picked.map((p) => p.product_id) })}
        >
          {picked.length > 1 ? `Add ${picked.length} to List` : "Add to List"}
        </Button>
      </div>
    </div>
  );
}
