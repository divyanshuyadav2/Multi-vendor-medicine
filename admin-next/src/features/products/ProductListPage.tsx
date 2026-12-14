"use client";

import { Boxes, Eye, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Can } from "@/core/auth";
import { DELETE_CONFIRM, useConfirm } from "@/shared/confirm/ConfirmProvider";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { type Column } from "@/shared/list/DataTable";
import { ServerListTable } from "@/shared/list/ServerListTable";
import { Button } from "@/shared/ui/Button";
import { Loader } from "@/shared/ui/Loader";
import { StatusDot } from "@/shared/ui/StatusDot";
import { deleteProduct, fetchProducts, PRODUCTS_KEY } from "./api";
import { ProductDetailsDialog } from "./ProductDetailsDialog";
import { StoreViewDialog } from "@/features/stores/StoreViewDialog";
import { StoreAddressDialog } from "./StoreAddressDialog";
import type { Product, ProductStore } from "./types";

const MODULE = "Product";

export function ProductListPage() {
  const confirm = useConfirm();
  const remove = useApiMutation({ run: deleteProduct, refresh: [[PRODUCTS_KEY]] });
  const [store, setStore] = useState<ProductStore | null>(null);
  const [details, setDetails] = useState<Product | null>(null);
  const [viewingStore, setViewingStore] = useState<number | null>(null);

  async function onDelete(product: Product) {
    if (
      await confirm({
        ...DELETE_CONFIRM,
        text: `Are you sure you want to delete "${product.product_name}"?`,
      })
    ) {
      remove.mutate(product.product_id);
    }
  }

  const columns: Column<Product>[] = [
    { key: "no", header: "S.No", cell: (_row, index) => index + 1, className: "w-20" },
    {
      key: "image",
      header: "Product Image",
      cell: (p) =>
        p.featured_image_url ? (
          // eslint-disable-next-line @next/next/no-img-element -- stored or remote address, no fixed size
          <img src={p.featured_image_url} alt="" className="size-16 rounded object-cover" />
        ) : (
          "-"
        ),
    },
    {
      key: "name",
      header: "Product Name",
      sortKey: "product_name",
      cell: (p) => (
        <span className="inline-flex items-center gap-2">
          <StatusDot status={p.status === 0 ? "draft" : "active"} />
          {p.product_name}
        </span>
      ),
    },
    { key: "brand", header: "Brand", cell: (p) => p.brand },
    { key: "gtin", header: "GTIN", cell: (p) => p.gtin },
    { key: "mpn", header: "MPN", cell: (p) => p.mpn },
    {
      key: "store",
      header: "Store Name",
      sortKey: "store_name",
      cell: (p) => (
        <button
          type="button"
          className="text-primary hover:underline"
          onClick={() => setStore(p.product_store)}
        >
          {p.product_store.store_name ?? "-"}
        </button>
      ),
    },
    {
      key: "actions",
      header: "Action",
      cell: (p) => (
        <div className="flex gap-2">
          <Can module={MODULE} action="EDIT">
            <Button
              asChild
              size="sm"
              variant="primary"
              aria-label={`Edit ${p.product_name}`}
              title="Edit"
            >
              <Link href={`/product/edit-product/${p.product_id}`}>
                <Pencil className="size-4" aria-hidden />
              </Link>
            </Button>
          </Can>
          <Can module={MODULE} action="DELETE">
            <Button
              size="sm"
              variant="danger"
              onClick={() => onDelete(p)}
              aria-label={`Delete ${p.product_name}`}
              title="Delete"
            >
              <Trash2 className="size-4" aria-hidden />
            </Button>
          </Can>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setDetails(p)}
            aria-label={`View ${p.product_name}`}
            title="View"
          >
            <Eye className="size-4" aria-hidden />
          </Button>
          <Can module={MODULE} action="EDIT">
            <Button
              asChild
              size="sm"
              variant="success"
              aria-label={`Manage inventory of ${p.product_name}`}
              title="Manage Inventory"
            >
              <Link href={`/product/manage-inventory/${p.product_id}`}>
                <Boxes className="size-4" aria-hidden />
              </Link>
            </Button>
          </Can>
        </div>
      ),
    },
  ];

  return (
    <>
      {remove.isPending && <Loader />}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg">Product List</h1>
        <Can module={MODULE} action="ADD">
          <Button asChild variant="success">
            <Link href="/product/add-products">
              <Plus className="size-4" aria-hidden /> Add Product
            </Link>
          </Button>
        </Can>
      </div>
      <ServerListTable
        queryKey={PRODUCTS_KEY}
        fetcher={fetchProducts}
        columns={columns}
        getRowId={(p) => p.product_id}
        emptyText="No Product available"
        alphabet
      />
      <StoreAddressDialog
        store={store}
        onClose={() => setStore(null)}
        onViewStore={(id) => {
          setStore(null);
          setViewingStore(id);
        }}
      />
      <StoreViewDialog storeId={viewingStore} onClose={() => setViewingStore(null)} />
      <ProductDetailsDialog product={details} onClose={() => setDetails(null)} />
    </>
  );
}
