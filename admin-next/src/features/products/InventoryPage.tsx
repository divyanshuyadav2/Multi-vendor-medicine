"use client";

import { useQuery } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { PageTitle } from "@/shared/layout/PageTitle";
import { notify } from "@/shared/notify/notifier";
import { Button } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { Input } from "@/shared/ui/Input";
import { Loader } from "@/shared/ui/Loader";
import { Switch } from "@/shared/ui/Switch";
import { http } from "@/core/auth";
import { INVENTORY_KEY } from "./formApi";

interface SaveEnvelope {
  status?: boolean;
  message?: string;
}

interface PackingChoice {
  id: number;
  name: string;
  unit_type: string;
  pack_size: string;
}

interface BatchRow {
  key: string;
  id?: number;
  packing_id: string;
  batch_number: string;
  expiry_date: string;
  sku: string;
  mrp: string;
  price: string;
  quantity: string;
  status: boolean;
}

interface InventoryOverviewData {
  product: { id: number; product_name: string; product_sku: string | null; mrp: string | null; price: string | null };
  packings: PackingChoice[];
  batches: {
    id: number;
    packing_id: number | null;
    packing_name: string;
    batch_number: string;
    expiry_date: string;
    sku: string;
    mrp: string;
    price: string;
    quantity: number;
    status: number;
  }[];
}

/** Manage medicine inventory by Packing + Batch Number + Expiry Date + MRP + Price + Quantity. */
export function InventoryPage({ productId }: { productId: number }) {
  const router = useRouter();
  const inventory = useQuery({
    queryKey: [INVENTORY_KEY, productId],
    queryFn: ({ signal }) =>
      http.get<InventoryOverviewData>(`product/inventory/list?product_id=${productId}`, { signal }),
  });

  const [draftRows, setDraftRows] = useState<BatchRow[] | null>(null);

  const packings = inventory.data?.packings ?? [];
  const product = inventory.data?.product;

  const initialRows = useMemo<BatchRow[]>(() => {
    if (!inventory.data) return [];
    const saved = inventory.data.batches ?? [];
    if (saved.length > 0) {
      return saved.map((b) => ({
        key: `saved-${b.id}`,
        id: b.id,
        packing_id: b.packing_id ? String(b.packing_id) : "",
        batch_number: b.batch_number ?? "",
        expiry_date: b.expiry_date ?? "",
        sku: b.sku ?? "",
        mrp: b.mrp ?? "",
        price: b.price ?? "",
        quantity: String(b.quantity ?? 0),
        status: b.status === 1,
      }));
    }
    const defaultPacking = inventory.data.packings?.[0]?.id ? String(inventory.data.packings[0].id) : "";
    return [
      {
        key: `new-1`,
        packing_id: defaultPacking,
        batch_number: "",
        expiry_date: "",
        sku: product?.product_sku ? `${product.product_sku}-B1` : `MED-${productId}-B1`,
        mrp: product?.mrp ?? "",
        price: product?.price ?? "",
        quantity: "0",
        status: true,
      },
    ];
  }, [inventory.data, product, productId]);

  const rows = draftRows ?? initialRows;

  const save = useApiMutation({
    run: async (payload: {
      product_id: number;
      inventories: {
        id?: number;
        packing_id: number;
        batch_number: string;
        expiry_date: string | null;
        sku: string;
        mrp: number | null;
        price: number;
        quantity: number;
        total_quantity: number;
        status: number;
        images: never[];
      }[];
    }) => {
      return http.post<SaveEnvelope>("product/inventory/manage", payload);
    },
    refresh: [[INVENTORY_KEY, productId]],
    onDone: () => setDraftRows(null),
  });

  function addRow() {
    const idx = rows.length + 1;
    setDraftRows([
      ...rows,
      {
        key: `new-${Date.now()}-${idx}`,
        packing_id: packings[0]?.id ? String(packings[0].id) : "",
        batch_number: "",
        expiry_date: "",
        sku: product?.product_sku ? `${product.product_sku}-B${idx}` : `MED-${productId}-B${idx}`,
        mrp: product?.mrp ?? "",
        price: product?.price ?? "",
        quantity: "0",
        status: true,
      },
    ]);
  }

  function updateRow(key: string, patch: Partial<BatchRow>) {
    setDraftRows(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  function removeRow(key: string) {
    setDraftRows(rows.filter((r) => r.key !== key));
  }

  function onSave() {
    if (rows.length === 0) return notify.toast.error("Please add at least one packing & batch row");
    for (const r of rows) {
      if (!r.packing_id) return notify.toast.error("Please select Packing for every row");
      if (!r.batch_number.trim()) return notify.toast.error("Please enter Batch Number for every row");
      if (!r.sku.trim()) return notify.toast.error("Please enter SKU for every row");
      if (r.price === "" || Number(r.price) < 0) return notify.toast.error("Please enter valid Price");
      if (r.quantity === "" || Number(r.quantity) < 0) return notify.toast.error("Please enter valid Quantity");
    }
    save.mutate({
      product_id: productId,
      inventories: rows.map((r) => ({
        ...(r.id ? { id: r.id } : {}),
        packing_id: Number(r.packing_id),
        batch_number: r.batch_number.trim(),
        expiry_date: r.expiry_date || null,
        sku: r.sku.trim(),
        mrp: r.mrp ? Number(r.mrp) : null,
        price: Number(r.price),
        quantity: Number(r.quantity),
        total_quantity: Number(r.quantity),
        status: r.status ? 1 : 0,
        images: [],
      })),
    });
  }

  return (
    <>
      {(inventory.isPending || save.isPending) && <Loader />}
      <PageTitle
        title="Medicine Batch & Packing Inventory"
        breadcrumbs={[
          { label: "Medicines", href: "/product/product-list" },
          { label: "Manage Inventory", active: true },
        ]}
      />
      <Card>
        <CardBody className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-heading">
                {product?.product_name || `Medicine #${productId}`}
              </h2>
              <p className="text-xs text-muted">
                SKU: {product?.product_sku || "—"} • Manage inventory by Packing & Batch Number (no color combinations)
              </p>
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={addRow}>
                <Plus className="mr-1 size-4" />
                Add Batch
              </Button>
              <Button type="button" onClick={onSave} disabled={save.isPending}>
                Save Inventory
              </Button>
              <Button type="button" variant="outline" onClick={() => router.push("/product/product-list")}>
                Back
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase text-muted">
                  <th className="py-2 pr-3">Packing *</th>
                  <th className="py-2 pr-3">Batch Number *</th>
                  <th className="py-2 pr-3">Expiry Date</th>
                  <th className="py-2 pr-3">SKU *</th>
                  <th className="py-2 pr-3">MRP (₹)</th>
                  <th className="py-2 pr-3">Price (₹) *</th>
                  <th className="py-2 pr-3">Stock Qty *</th>
                  <th className="py-2 pr-3">Active</th>
                  <th className="py-2 text-right">Remove</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.key} className="border-b border-border/60">
                    <td className="py-2 pr-3">
                      <select
                        className="h-9 rounded-md border border-border bg-surface px-2 text-sm"
                        value={r.packing_id}
                        onChange={(e) => updateRow(r.key, { packing_id: e.target.value })}
                      >
                        <option value="">Select Packing</option>
                        {packings.map((p) => (
                          <option key={p.id} value={String(p.id)}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2 pr-3">
                      <Input
                        className="h-9 w-32"
                        value={r.batch_number}
                        onChange={(e) => updateRow(r.key, { batch_number: e.target.value })}
                        placeholder="e.g. B2409A"
                      />
                    </td>
                    <td className="py-2 pr-3">
                      <Input
                        type="date"
                        className="h-9 w-36"
                        value={r.expiry_date}
                        onChange={(e) => updateRow(r.key, { expiry_date: e.target.value })}
                      />
                    </td>
                    <td className="py-2 pr-3">
                      <Input
                        className="h-9 w-32"
                        value={r.sku}
                        onChange={(e) => updateRow(r.key, { sku: e.target.value })}
                      />
                    </td>
                    <td className="py-2 pr-3">
                      <Input
                        className="h-9 w-24"
                        value={r.mrp}
                        onChange={(e) => updateRow(r.key, { mrp: e.target.value })}
                        placeholder="0.00"
                      />
                    </td>
                    <td className="py-2 pr-3">
                      <Input
                        className="h-9 w-24"
                        value={r.price}
                        onChange={(e) => updateRow(r.key, { price: e.target.value })}
                        placeholder="0.00"
                      />
                    </td>
                    <td className="py-2 pr-3">
                      <Input
                        type="number"
                        className="h-9 w-20"
                        value={r.quantity}
                        onChange={(e) => updateRow(r.key, { quantity: e.target.value })}
                      />
                    </td>
                    <td className="py-2 pr-3">
                      <Switch
                        label="Active"
                        checked={r.status}
                        onCheckedChange={(checked) => updateRow(r.key, { status: checked })}
                      />
                    </td>
                    <td className="py-2 text-right">
                      <Button type="button" variant="ghost" size="sm" onClick={() => removeRow(r.key)}>
                        <Trash2 className="size-4 text-danger" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>
    </>
  );
}
