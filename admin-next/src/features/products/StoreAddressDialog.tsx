"use client";

import { Can } from "@/core/auth";
import { Button } from "@/shared/ui/Button";
import { Modal } from "@/shared/ui/Modal";
import type { ProductStore } from "./types";

/** The store a product belongs to: its name and address (Angular `store-address-popup`). */
export function StoreAddressDialog({
  store,
  onClose,
  onViewStore,
}: {
  store: ProductStore | null;
  onClose: () => void;
  /** Opens the full details of the store (needs the Store VIEW permission). */
  onViewStore: (storeId: number) => void;
}) {
  const rows: [string, string | null | undefined][] = store
    ? [
        ["Store Name", store.store_name],
        ["Address line 1", store.address_1],
        ["Street or Avenue", store.address_2],
        ["District", store.city],
        ["Township", store.township],
        ["Neighborhood", store.neighborhood],
        ["State", store.state_name],
        ["Country", store.country_name],
        ["Email", store.email],
        ["Mobile", store.mobile ? `${store.calling_code ?? ""} ${store.mobile}`.trim() : null],
      ]
    : [];
  return (
    <Modal
      open={store !== null}
      onOpenChange={(open) => !open && onClose()}
      title="Store Address"
      footer={
        <>
          <Button variant="navy" onClick={onClose}>
            Close
          </Button>
          {store && (
            <Can module="Store" action="VIEW">
              <Button variant="navy" onClick={() => onViewStore(store.id)}>
                View Store
              </Button>
            </Can>
          )}
        </>
      }
    >
      <dl className="grid grid-cols-[10rem_1fr] gap-x-4 gap-y-2">
        {rows
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted">{label}</dt>
              <dd className="capitalize-first break-words">{value}</dd>
            </div>
          ))}
      </dl>
    </Modal>
  );
}
