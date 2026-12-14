"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Button } from "@/shared/ui/Button";
import { Modal } from "@/shared/ui/Modal";
import { RichTextView } from "@/shared/ui/RichTextView";
import { ImageGallery } from "@/shared/ui/ImageGallery";
import { Tabs } from "@/shared/ui/Tabs";
import { toEditorHtml } from "@/shared/utils/htmlText";
import type { Product } from "./types";

const TABS = [
  { id: "details", label: "Product Details" },
  { id: "category", label: "Category" },
  { id: "attribute", label: "Attribute" },
] as const;
type TabId = (typeof TABS)[number]["id"];

/** A label and its value on one line, as the old pop-up showed them ("Brand: Salomon"). */
function Line({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <span className="font-semibold text-heading">{label}:</span> <span>{children || "—"}</span>
    </div>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-1 font-semibold text-heading">{title}</h3>
      {children}
    </section>
  );
}

/** The attributes of a product grouped by name: Color: Red, Blue. */
function groupAttributes(product: Product): [string, string[]][] {
  const groups = new Map<string, string[]>();
  for (const a of product.attr) {
    const value = a.attribute_value?.attribute_value_name;
    if (a.attribute_name && value)
      groups.set(a.attribute_name, [...(groups.get(a.attribute_name) ?? []), value]);
  }
  return [...groups];
}

/** Read-only details of one product in three tabs (Angular `product-details-popup`), with Close and Edit. */
export function ProductDetailsDialog({
  product,
  onClose,
}: {
  product: Product | null;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<TabId>("details");
  const attributes = useMemo(() => (product ? groupAttributes(product) : []), [product]);

  const close = () => {
    onClose();
    setTab("details"); // the next product opens on its first tab
  };

  return (
    <Modal
      open={product !== null}
      onOpenChange={(open) => !open && close()}
      title="Product Details"
      size="wide"
      variant="sheet"
      divided={false}
      footer={
        product && (
          <>
            <Button variant="navy" size="sm" onClick={close}>
              Close
            </Button>
            <Button asChild variant="navy" size="sm">
              <Link href={`/product/edit-product/${product.product_id}`}>Edit</Link>
            </Button>
          </>
        )
      }
    >
      {product && (
        <div className="space-y-5">
          <Tabs tabs={TABS} value={tab} onChange={setTab} justified label="Product sections" />
          {tab === "details" && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Line label="Product Name">{product.product_name}</Line>
                <Line label="Brand">{product.brand}</Line>
                <Line label="GTIN">{product.gtin}</Line>
                <Line label="MPN">{product.mpn}</Line>
                <Line label="SKU Code">{product.product_sku}</Line>
                <Line label="Price">{product.price ? `$${product.price}` : ""}</Line>
              </div>
              <Block title="Keywords/tags">{product.keywords.join(", ") || "—"}</Block>
              <Block title="Product Description">
                <RichTextView html={toEditorHtml(product.description ?? "")} />
              </Block>
              <Block title="Product Specifications">
                <RichTextView html={toEditorHtml(product.specification ?? "")} />
              </Block>
              <Block title="Product Images">
                {product.gallery.length === 0 ? (
                  <p className="text-muted">No images.</p>
                ) : (
                  <ImageGallery images={product.gallery.map((g) => ({ url: g.image_url ?? "" }))} />
                )}
              </Block>
            </div>
          )}
          {tab === "category" && (
            <Block title="Category Tree">{product.category_map.join(" > ") || "—"}</Block>
          )}
          {tab === "attribute" && (
            <Block title="Product Variations">
              {attributes.length === 0 ? (
                <p className="text-muted">No attributes.</p>
              ) : (
                <ul className="space-y-2">
                  {attributes.map(([name, values]) => (
                    <li key={name}>
                      <span className="font-semibold">{name}:</span> {values.join(", ")}
                    </li>
                  ))}
                </ul>
              )}
            </Block>
          )}
        </div>
      )}
    </Modal>
  );
}
