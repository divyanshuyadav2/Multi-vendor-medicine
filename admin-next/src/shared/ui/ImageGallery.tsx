"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useState } from "react";
import { cn } from "@/shared/utils/cn";

export interface GalleryImage {
  url: string;
  alt?: string;
}

/**
 * A row of small pictures that open large when clicked, with previous and next buttons, a counter, and the arrow keys
 * and Escape. Used where pictures are only looked at (a store's or a product's pictures in a details dialog).
 */
export function ImageGallery({
  images,
  thumbClassName = "size-24",
  className = "flex flex-wrap gap-2",
  fit = "cover",
}: {
  images: GalleryImage[];
  /** The size of a small picture, as classes. */
  thumbClassName?: string;
  /** How the small pictures are laid out, as classes (a grid with wide gaps in the store window). */
  className?: string;
  /** `cover` fills the square and crops; `contain` shows the whole picture (papers and screenshots stay readable). */
  fit?: "cover" | "contain";
}) {
  const [open, setOpen] = useState<number | null>(null);
  const shown = images.filter((i) => i.url);
  if (shown.length === 0) return null;
  const step = (by: number) =>
    setOpen((i) => (i === null ? i : (i + by + shown.length) % shown.length));
  const current = open === null ? null : shown[open];

  return (
    <>
      <ul className={className}>
        {shown.map((image, index) => (
          <li key={`${image.url}-${index}`}>
            <button
              type="button"
              onClick={() => setOpen(index)}
              aria-label={`View image ${index + 1} of ${shown.length} larger`}
              title="Click to enlarge"
              className="block cursor-zoom-in rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- stored or remote address, no fixed size */}
              <img
                src={image.url}
                alt={image.alt ?? ""}
                className={cn(
                  "rounded border border-border",
                  fit === "contain" ? "bg-surface object-contain p-1" : "object-cover",
                  thumbClassName,
                )}
              />
            </button>
          </li>
        ))}
      </ul>

      <Dialog.Root open={open !== null} onOpenChange={(next) => !next && setOpen(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[60] bg-black/80" />
          <Dialog.Content
            aria-describedby={undefined}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") step(1);
              if (e.key === "ArrowLeft") step(-1);
            }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 outline-none"
            // a click on the dark area (not on the picture or a button) closes it
            onClick={(e) => e.target === e.currentTarget && setOpen(null)}
          >
            <Dialog.Title className="sr-only">
              Image {open === null ? "" : open + 1} of {shown.length}
            </Dialog.Title>
            {current && (
              // eslint-disable-next-line @next/next/no-img-element -- stored or remote address, no fixed size
              <img
                src={current.url}
                alt={current.alt ?? `Image ${(open ?? 0) + 1}`}
                className="max-h-[85vh] max-w-[90vw] rounded object-contain shadow-pop"
              />
            )}
            <Dialog.Close
              aria-label="Close"
              className="absolute right-4 top-4 rounded-full bg-black/60 p-2 text-white hover:bg-black/80"
            >
              <X className="size-5" aria-hidden />
            </Dialog.Close>
            {shown.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous image"
                  onClick={() => step(-1)}
                  className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-3 text-white hover:bg-black/80"
                >
                  <ChevronLeft className="size-6" aria-hidden />
                </button>
                <button
                  type="button"
                  aria-label="Next image"
                  onClick={() => step(1)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-3 text-white hover:bg-black/80"
                >
                  <ChevronRight className="size-6" aria-hidden />
                </button>
                <p
                  aria-live="polite"
                  className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-sm text-white"
                >
                  {(open ?? 0) + 1} / {shown.length}
                </p>
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
