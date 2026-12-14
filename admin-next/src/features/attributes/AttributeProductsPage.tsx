"use client";

import { useQuery } from "@tanstack/react-query";
import { usePermission } from "@/core/auth";
import { PageTitle } from "@/shared/layout/PageTitle";
import { type Column } from "@/shared/list/DataTable";
import { ServerListTable } from "@/shared/list/ServerListTable";
import { attributeProductsKey, fetchProductsOfAttribute } from "@/features/products/api";
import type { Product } from "@/features/products/types";
import { StatusDot } from "@/shared/ui/StatusDot";
import { useMemo } from "react";
import { useConfirm } from "@/shared/confirm/ConfirmProvider";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { Button } from "@/shared/ui/Button";
import { Trash2 } from "lucide-react";
import { AddProductToAttribute } from "./AddProductToAttribute";
import { ATTRIBUTES_KEY, fetchAttribute, removeProductFromAttribute } from "./api";

/** The products one attribute is assigned to. The server lists only the products this user may see. */
export function AttributeProductsPage({ attributeId }: { attributeId: number }) {
  const allowed = usePermission("Product", "VIEW");
  // adding or removing changes the products and the attribute, so it needs the right to edit both
  const mayEditProducts = usePermission("Product", "EDIT");
  const mayEditAttributes = usePermission("Product Attribute", "EDIT");
  const canAssign = mayEditProducts && mayEditAttributes;
  const confirm = useConfirm();
  const remove = useApiMutation({
    run: removeProductFromAttribute,
    refresh: [[attributeProductsKey(attributeId)]],
  });
  const fetcher = useMemo(() => fetchProductsOfAttribute(attributeId), [attributeId]);
  const attribute = useQuery({
    queryKey: [ATTRIBUTES_KEY, "one", attributeId],
    queryFn: ({ signal }) => fetchAttribute(attributeId, signal),
  });
  const name = attribute.data?.attribute_name;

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
      cell: (p) => p.product_store?.store_name ?? "-",
    },
    ...(canAssign
      ? [
          {
            key: "actions",
            header: "Action",
            cell: (p: Product) => (
              <Button
                size="sm"
                variant="danger"
                aria-label={`Remove ${p.product_name}`}
                title="Remove from this attribute"
                onClick={async () => {
                  if (
                    await confirm({
                      title: "Remove Product",
                      text: `Remove "${p.product_name}" from ${name ?? "this attribute"}? The values picked for it are removed too.`,
                      confirmText: "Remove",
                      tone: "danger",
                    })
                  ) {
                    remove.mutate({ attributeId, productId: p.product_id });
                  }
                }}
              >
                <Trash2 className="size-4" aria-hidden />
              </Button>
            ),
          },
        ]
      : []),
  ];

  return (
    <>
      <PageTitle
        title={name ? `Products of ${name}` : "Attribute Products"}
        breadcrumbs={[
          { label: "Product Attribute", href: "/attribute/attribute-list" },
          { label: "Products", active: true },
        ]}
      />
      {allowed && canAssign && <AddProductToAttribute attributeId={attributeId} />}
      {allowed ? (
        <ServerListTable
          queryKey={attributeProductsKey(attributeId)}
          fetcher={fetcher}
          columns={columns}
          getRowId={(p) => p.product_id}
          emptyText="No product is assigned to this attribute"
        />
      ) : (
        <p role="alert" className="text-danger">
          You do not have permission to view products.
        </p>
      )}
    </>
  );
}
