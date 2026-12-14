"use client";

import { ImagePlus, X } from "lucide-react";
import { useState } from "react";
import { notify } from "@/shared/notify/notifier";
import { validateImageFiles } from "@/shared/upload/validateImages";
import { uploadProductImage } from "./formApi";
import type { ProductImage } from "./types";

const DEFAULT_MAX = 5;

/** The pictures of one inventory line: small thumbnails with a remove button, and an upload button (up to 5). */
export function InventoryImages({
  value,
  onChange,
  label,
  max = DEFAULT_MAX,
}: {
  value: ProductImage[];
  onChange: (images: ProductImage[]) => void;
  /** Names the controls for assistive tech, e.g. "Size: S, Color: Red". */
  label: string;
  /** How many pictures at most. */
  max?: number;
}) {
  const [uploading, setUploading] = useState(false);
  const full = value.length >= max;

  async function pick(files: File[]) {
    const { accepted, errors } = validateImageFiles(files, {
      existing: value.length,
      maxFiles: max,
    });
    errors.forEach((message) => notify.toast.error(message));
    setUploading(true);
    const images = [...value];
    for (const file of accepted) {
      try {
        images.push(await uploadProductImage(file));
        onChange([...images]);
      } catch (error) {
        notify.toast.error(error);
      }
    }
    setUploading(false);
  }

  return (
    <div className="space-y-1">
      <ul className="flex flex-wrap gap-1">
        {value.map((image, i) => (
          <li key={image.url} className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element -- stored or remote address, no fixed size */}
            <img
              src={image.url}
              alt=""
              className="size-13 rounded border border-border object-cover"
            />
            <button
              type="button"
              aria-label={`Remove image ${i + 1} of ${label}`}
              onClick={() => onChange(value.filter((_, j) => j !== i))}
              className="absolute -right-1 -top-1 rounded-full bg-black/70 p-0.5 text-white hover:bg-danger"
            >
              <X className="size-3" />
            </button>
          </li>
        ))}
      </ul>
      <label
        className={`inline-flex cursor-pointer items-center gap-1 rounded border border-primary px-2 py-1 text-xs text-primary hover:bg-primary/5 ${
          full || uploading ? "pointer-events-none opacity-50" : ""
        }`}
      >
        <ImagePlus className="size-3.5" aria-hidden />
        {uploading ? "Uploading..." : "Upload"}
        <input
          type="file"
          accept="image/jpeg,image/jpg,image/png"
          multiple
          hidden
          aria-label={`Upload images for ${label}`}
          disabled={full || uploading}
          onChange={(e) => {
            void pick(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
      </label>
      <small className="block text-muted">
        {value.length}/{max}
      </small>
    </div>
  );
}
