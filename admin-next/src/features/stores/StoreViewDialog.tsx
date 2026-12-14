"use client";

import { useQuery } from "@tanstack/react-query";
import { Avatar } from "@/shared/ui/Avatar";
import { Button } from "@/shared/ui/Button";
import { Loader } from "@/shared/ui/Loader";
import { ImageGallery } from "@/shared/ui/ImageGallery";
import { Modal } from "@/shared/ui/Modal";
import { fetchStore, STORES_KEY } from "./api";
import type { StoreDetail, StoreDocumentFile } from "./types";

/** A label and its value; a `wide` row (a list of files) puts the value under the label. */
type Row = [string, React.ReactNode, ("wide" | undefined)?];

/** An optional heading and its label/value lines, one per line like the old window; lines with no value are left out. */
function Section({ title, rows }: { title?: string; rows: Row[] }) {
  const shown = rows.filter(([, value]) => value !== null && value !== undefined && value !== "");
  if (shown.length === 0) return null;
  return (
    <section className="space-y-3">
      {title && <h3 className="text-base font-semibold">{title}</h3>}
      <dl className="space-y-3">
        {shown.map(([label, value, wide]) =>
          wide ? (
            <div key={label} className="min-w-0 space-y-1">
              <dt className="font-medium text-heading">{label}</dt>
              <dd>{value}</dd>
            </div>
          ) : (
            <div key={label} className="grid min-w-0 grid-cols-1 gap-x-6 sm:grid-cols-2">
              <dt className="font-medium text-heading">{label}</dt>
              <dd className="break-words">{value}</dd>
            </div>
          ),
        )}
      </dl>
    </section>
  );
}

function Files({ files }: { files: StoreDocumentFile[] }) {
  if (files.length === 0) return <span className="text-muted">-</span>;
  return (
    <span className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
      {files.map((f, index) => (
        <a
          key={f.id}
          href={f.url ?? undefined}
          target="_blank"
          rel="noreferrer"
          className="text-primary underline"
        >
          {f.image_name?.replace(/^\d+_/, "") || `File ${index + 1}`}
        </a>
      ))}
    </span>
  );
}

function DetailBody({ store }: { store: StoreDetail }) {
  const a = store.address;
  const b = store.bank_details;
  const place = (p: typeof a | typeof b): Row[] => [
    ["Country", p.country_name],
    ["State", p.state_name],
    ["City", p.city],
    ["Address Line 1", p.address_1],
    ["Address Line 2", p.address_2],
  ];
  const d = store.documents;
  return (
    <div className="space-y-6">
      <Section
        rows={[
          ["Store Name", store.store_name],
          ["GSTIN", store.ruc],
          ["Store Registration Id", store.store_reg_id],
          ["Email", store.email],
          ["Business Website", store.website],
          ["Phone Number", store.mobile ? `${store.calling_code ?? ""}${store.mobile}` : null],
        ]}
      />
      <Section
        title="Store Address"
        rows={[
          ...place(a),
          ["Map Pin Location", a.latitude && a.longitude ? `${a.latitude}, ${a.longitude}` : null],
        ]}
      />
      <Section
        title="Store Documents"
        rows={[
          // the store's identity paper, when it has one
          ...((d.identity?.length ?? 0) > 0
            ? [["Document", <Files key="identity" files={d.identity!} />, "wide"] as Row]
            : []),
        ]}
      />
      {store.open_hours.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-base font-semibold">Opening Hours</h3>
          <table className="w-full text-left text-sm">
            <thead className="text-muted">
              <tr>
                <th className="py-1 pr-4 font-medium">Day</th>
                <th className="py-1 pr-4 font-medium">Status</th>
                <th className="py-1 pr-4 font-medium">From</th>
                <th className="py-1 font-medium">To</th>
              </tr>
            </thead>
            <tbody>
              {store.open_hours.map((h) => (
                <tr key={h.day} className="border-t border-border">
                  <td className="py-1 pr-4">{h.day}</td>
                  <td className="py-1 pr-4 capitalize">{h.status}</td>
                  <td className="py-1 pr-4">{h.status === "open" ? h.from : "N/A"}</td>
                  <td className="py-1">{h.status === "open" ? h.to : "N/A"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      {store.staff.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-base font-semibold">Staff Members</h3>
          <ul className="space-y-2">
            {store.staff.map((m) => (
              <li key={m.id} className="flex items-center gap-3">
                <Avatar src={m.image_url} className="size-10" />
                <span>
                  {`${m.first_name ?? ""} ${m.last_name ?? ""}`.trim()}
                  {m.employee_position_name && (
                    <span className="block text-xs text-muted">{m.employee_position_name}</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Section
        title="Store Bank Detail"
        rows={[
          ["Bank Name", b.bank_name_label || b.bank_name],
          ["Account Type", b.account_type_name || b.account_type],
          ["Account Holder Name", b.account_holder_name],
          ["Account Number", b.account_number],
          ["ABA Number", b.aba_number],
          ...place(b),
        ]}
      />
      {store.images.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-base font-semibold">Store Images</h3>
          <ImageGallery
            images={store.images.map((i) => ({ url: i.url ?? "" }))}
            className="grid grid-cols-2 gap-6 pt-2 sm:grid-cols-4"
            thumbClassName="h-36 w-full max-w-44 shadow-sm"
            fit="contain"
          />
        </section>
      )}
    </div>
  );
}

/** Read-only view of one store (Angular `store-view`). */
export function StoreViewDialog({
  storeId,
  onClose,
}: {
  storeId: number | null;
  onClose: () => void;
}) {
  const { data, isPending, isError } = useQuery({
    queryKey: [STORES_KEY, "detail", storeId],
    queryFn: ({ signal }) => fetchStore(storeId as number, signal),
    enabled: storeId !== null,
  });
  return (
    <Modal
      open={storeId !== null}
      onOpenChange={(open) => !open && onClose()}
      title="Store Details"
      size="xl"
      variant="sheet"
      footer={
        <Button className="bg-sidebar text-white hover:bg-sidebar/90" onClick={onClose}>
          Close
        </Button>
      }
    >
      {storeId !== null && isPending && <Loader />}
      {isError && <p className="text-danger">The store could not be loaded.</p>}
      {data === null && <p className="text-muted">Store not found.</p>}
      {data && <DetailBody store={data} />}
    </Modal>
  );
}
