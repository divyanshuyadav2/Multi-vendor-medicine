"use client";

import { MapPin } from "lucide-react";
import { useState } from "react";
import { Modal } from "@/shared/ui/Modal";
import type { ApplicationSection } from "../types";
import { valueOf, type SectionDef } from "./sections";

const hasPin = (lat: unknown, lng: unknown) =>
  Number.isFinite(Number(lat)) &&
  Number.isFinite(Number(lng)) &&
  Number(lat) !== 0 &&
  Number(lng) !== 0 &&
  lat !== "" &&
  lng !== "";

/** One part of the application, read only: a label and a value for each field, and a map for a field with a pin. */
export function SectionFields({ def, data }: { def: SectionDef; data: ApplicationSection | null }) {
  const [pin, setPin] = useState<{ title: string; lat: string; lng: string } | null>(null);
  if (!data) return <p className="py-6 text-muted">The vendor has not filled in this part yet.</p>;
  return (
    <div className="space-y-5 pt-4">
      {def.groups.map((group, i) => (
        <section key={i}>
          {group.heading && <h3 className="mb-2 font-semibold">{group.heading}</h3>}
          <dl className="grid gap-4 sm:grid-cols-2">
            {group.fields
              .filter((f) => !f.when || f.when(data))
              .map((f) => {
                const value = valueOf(f, data);
                const [lat, lng] = f.pin ? [data[f.pin[0]], data[f.pin[1]]] : [null, null];
                return (
                  <div key={f.label}>
                    <dt className="text-sm text-muted">{f.label}</dt>
                    <dd className="mt-0.5 flex items-center gap-2 break-words rounded-md border border-border bg-surface-muted px-3 py-2">
                      <span className="min-w-0 flex-1">
                        {value === null || value === "" ? "—" : String(value)}
                      </span>
                      {f.pin && hasPin(lat, lng) && (
                        <button
                          type="button"
                          aria-label={`View ${f.label} on the map`}
                          title="View on map"
                          onClick={() =>
                            setPin({ title: f.label, lat: String(lat), lng: String(lng) })
                          }
                          className="text-primary hover:text-primary/80"
                        >
                          <MapPin className="size-4" aria-hidden />
                        </button>
                      )}
                    </dd>
                  </div>
                );
              })}
          </dl>
        </section>
      ))}
      <Modal
        open={pin !== null}
        onOpenChange={(open) => !open && setPin(null)}
        title={`${pin?.title ?? ""} location`}
        size="lg"
      >
        {pin && (
          <iframe
            title="Map"
            className="h-96 w-full rounded-md border border-border"
            src={`https://maps.google.com/maps?q=${pin.lat},${pin.lng}&z=16&output=embed`}
          />
        )}
      </Modal>
    </div>
  );
}
