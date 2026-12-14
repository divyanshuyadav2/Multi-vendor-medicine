"use client";

import { FileText } from "lucide-react";
import { useState } from "react";
import { Modal } from "@/shared/ui/Modal";
import type { ApplicationDocument } from "../types";

const NAMES: Record<string, string> = {
  identity_doc: "Identity Document",
  bank_or_credit: "Bank/Credit Document",
  certificate: "Business Certificate",
  license: "Business License",
  bill: "Proof of Address",
  drug_licence: "Drug Licence (Form 20/21, 20A/21A, 20B/21B)",
  pharmacist_registration: "Registered Pharmacist Certificate",
  gst_certificate: "GST Registration Certificate",
  pan_card: "PAN Card",
  aadhaar_card: "Aadhaar Card",
  passport_photo: "Passport-size Photograph",
  cancelled_cheque: "Cancelled Cheque / Bank Statement",
  shop_establishment: "Shop & Establishment / Trade Licence",
  address_proof: "Shop Address Proof",
};
const typeName = (type: string) =>
  NAMES[type] ?? type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
const isImage = (d: ApplicationDocument) => /\.(jpe?g|png|gif|webp)$/i.test(d.filename);

/** The documents the vendor sent, grouped by kind; one opens in a window to read. */
export function DocumentsList({ documents }: { documents: ApplicationDocument[] }) {
  const [open, setOpen] = useState<ApplicationDocument | null>(null);
  if (documents.length === 0) return null;
  const groups = new Map<string, ApplicationDocument[]>();
  for (const d of documents)
    groups.set(typeName(d.document_type), [...(groups.get(typeName(d.document_type)) ?? []), d]);
  return (
    <section className="mt-6 border-t border-border pt-4">
      <h3 className="font-semibold">Documents</h3>
      {[...groups].map(([name, items]) => (
        <div key={name}>
          <h4 className="mb-2 mt-4 text-sm text-muted">{name}</h4>
          <ul className="space-y-2">
            {items.map((d) => (
              <li key={d.id}>
                <button
                  type="button"
                  disabled={!d.url}
                  onClick={() => setOpen(d)}
                  className="flex w-full items-center gap-3 rounded-md border border-border p-3 text-left hover:bg-surface-muted disabled:opacity-50"
                >
                  <FileText className="size-5 shrink-0 text-primary" aria-hidden />
                  <span className="break-all">{d.filename}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <Modal
        open={open !== null}
        onOpenChange={(next) => !next && setOpen(null)}
        title={open?.filename ?? ""}
        size="lg"
      >
        {open?.url &&
          (isImage(open) ? (
            // eslint-disable-next-line @next/next/no-img-element -- a vendor's uploaded file, no fixed size
            <img src={open.url} alt={open.filename} className="mx-auto max-h-[70vh]" />
          ) : (
            <iframe title={open.filename} src={open.url} className="h-[70vh] w-full" />
          ))}
      </Modal>
    </section>
  );
}
