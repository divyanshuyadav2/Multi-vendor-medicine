"use client";

import { useState } from "react";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { Button } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { Loader } from "@/shared/ui/Loader";
import { saveProductImages, type ProductImagesInput } from "./formApi";
import { InventoryImages } from "./InventoryImages";
import type { ImportedProduct, ProductImage } from "./types";

interface Edits {
  images: ProductImage[];
  /** The picture of each attribute value, by value id. */
  values: Record<number, ProductImage[]>;
}

/** After an import: each product's pictures, and one picture for each attribute value it uses. */
export function BulkImagesStep({ products }: { products: ImportedProduct[] }) {
  const [edits, setEdits] = useState<Record<number, Edits>>({});
  const save = useApiMutation({ run: saveProductImages, feedback: "toast" });

  const of = (id: number): Edits => edits[id] ?? { images: [], values: {} };
  const change = (id: number, patch: Partial<Edits>) =>
    setEdits((current) => ({ ...current, [id]: { ...of(id), ...patch } }));

  function onSave() {
    const body: ProductImagesInput[] = products.map((p) => {
      const e = of(p.id);
      return {
        id: p.id,
        images: e.images.map((i) => ({ image_name: i.image_name, dir_name: i.dir_name })),
        attribute_images: Object.entries(e.values).flatMap(([valueId, images]) =>
          images.slice(0, 1).map((i) => ({
            attribute_value_id: Number(valueId),
            image_name: i.image_name,
            dir_name: i.dir_name,
          })),
        ),
      };
    });
    save.mutate(body);
  }

  return (
    <Card className="mt-4">
      {save.isPending && <Loader />}
      <CardBody className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base">
            Product SKUs - Upload Images{" "}
            <span className="text-muted">({products.length} SKUs)</span>
          </h2>
          <Button onClick={onSave} disabled={save.isPending}>
            Save Images
          </Button>
        </div>
        {products.map((p) => (
          <div
            key={p.id}
            className="grid gap-4 rounded-lg border border-border p-4 md:grid-cols-[16rem_1fr]"
          >
            <div className="space-y-2">
              <p className="font-medium text-heading">
                SKU - {p.product_sku}
                <span
                  className={`ml-2 rounded px-1.5 py-0.5 text-xs text-white ${p.action === "updated" ? "bg-success" : "bg-info"}`}
                >
                  {p.action}
                </span>
              </p>
              <p className="text-muted">{p.name}</p>
              {p.images_preserved && (
                <p className="text-xs text-muted">
                  Existing pictures are kept unless you upload new ones.
                </p>
              )}
              <InventoryImages
                label={`SKU ${p.product_sku}`}
                value={of(p.id).images}
                onChange={(images) => change(p.id, { images })}
              />
            </div>
            <div>
              <h3 className="mb-2 text-sm font-medium text-heading">Attribute Images</h3>
              {p.attribute_combinations.length === 0 ? (
                <p className="text-muted">No attributes available</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {p.attribute_combinations.slice(0, 12).map((c) => (
                    <div key={c.attribute_value_id} className="rounded border border-border p-2">
                      <p className="text-xs">
                        <strong>{c.attribute}</strong>
                        <span className="block text-primary">{c.value}</span>
                      </p>
                      <InventoryImages
                        max={1}
                        label={`${c.attribute} ${c.value}`}
                        value={of(p.id).values[c.attribute_value_id] ?? []}
                        onChange={(images) =>
                          change(p.id, {
                            values: { ...of(p.id).values, [c.attribute_value_id]: images },
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </CardBody>
    </Card>
  );
}
