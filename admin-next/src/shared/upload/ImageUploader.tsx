"use client";

import { ArrowLeft, ArrowRight, GripVertical, ImagePlus, Info, X } from "lucide-react";
import { useDropzone } from "react-dropzone";
import { useState } from "react";
import { notify } from "@/shared/notify/notifier";
import { Spinner } from "@/shared/ui/Loader";
import { cn } from "@/shared/utils/cn";
import {
  DEFAULT_MAX_FILES,
  DEFAULT_MAX_SIZE_MB,
  IMAGE_MESSAGES,
  validateImageFiles,
} from "./validateImages";

export interface ImageUploaderProps {
  /** Stored image URLs. The first one is the main image. */
  value: string[];
  onChange: (urls: string[]) => void;
  /** Uploads one file and returns its URL. Each feature supplies its own (see `uploadFile`). */
  upload: (file: File) => Promise<string>;
  maxFiles?: number;
  maxSizeMb?: number;
  disabled?: boolean;
}

/**
 * Port of `app-custom-image-uploader`: click or drop images, the same type, size and count rules, remove,
 * and reorder: drag a picture onto another to move it, or use the arrow buttons (keyboard friendly).
 */
export function ImageUploader({
  value,
  onChange,
  upload,
  maxFiles = DEFAULT_MAX_FILES,
  maxSizeMb = DEFAULT_MAX_SIZE_MB,
  disabled,
}: ImageUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);
  const full = value.length >= maxFiles;

  async function handleFiles(files: File[]) {
    const { accepted, errors } = validateImageFiles(files, {
      existing: value.length,
      maxFiles,
      maxSizeMb,
    });
    errors.forEach((message) => notify.toast.error(message));

    setUploading(true);
    const urls = [...value]; // local copy: `value` would be stale after the first await
    for (const file of accepted) {
      try {
        urls.push(await upload(file));
        onChange([...urls]);
      } catch (error) {
        notify.toast.error(error);
      }
    }
    setUploading(false);
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { "image/png": [".png"], "image/jpeg": [".jpg", ".jpeg"] },
    disabled: disabled || full || uploading,
    onDropAccepted: handleFiles,
    onDropRejected: () => notify.toast.error(IMAGE_MESSAGES.type),
  });

  const move = (from: number, to: number) => {
    const next = [...value];
    next.splice(to, 0, next.splice(from, 1)[0]);
    onChange(next);
  };

  const endDrag = () => {
    setDragFrom(null);
    setDragOver(null);
  };

  return (
    <div className="space-y-3">
      <div
        {...getRootProps()}
        className={cn(
          "flex min-h-28 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-input p-4 text-center text-muted transition-colors hover:border-primary",
          isDragActive && "border-primary bg-primary/5",
          (disabled || full) && "cursor-not-allowed opacity-60 hover:border-input",
        )}
      >
        <input {...getInputProps()} aria-label="Upload images" />
        {uploading ? (
          <Spinner className="text-primary" />
        ) : (
          <ImagePlus className="size-6" aria-hidden />
        )}
        <p>
          {full
            ? `Maximum of ${maxFiles} images reached`
            : "Click or drop images here (PNG or JPG)"}
        </p>
      </div>

      {value.length > 0 && (
        <ul className="flex flex-wrap gap-3">
          {value.map((url, i) => (
            <li
              key={url}
              draggable={!disabled}
              onDragStart={(e) => {
                e.dataTransfer.effectAllowed = "move";
                setDragFrom(i);
              }}
              onDragOver={(e) => {
                if (dragFrom === null) return;
                e.preventDefault();
                setDragOver(i);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragFrom !== null && dragFrom !== i) move(dragFrom, i);
                endDrag();
              }}
              onDragEnd={endDrag}
              className={cn(
                "relative w-36 overflow-hidden rounded-lg border-2 border-border",
                !disabled && "cursor-grab",
                i === 0 && "border-warning",
                dragFrom === i && "opacity-40",
                dragOver === i && dragFrom !== i && "border-primary",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- remote user-uploaded URLs, no fixed size */}
              <img
                src={url}
                alt={`Image ${i + 1}`}
                draggable={false}
                className="h-36 w-36 object-cover"
              />
              {/* the picture's place in the order (the first is the main one), as in the old gallery */}
              <span
                aria-hidden
                data-testid="image-position"
                className="absolute bottom-11 left-1 flex size-6 items-center justify-center rounded-full bg-black/70 text-xs font-semibold text-white"
              >
                {i + 1}
              </span>
              <GripVertical
                className="absolute bottom-10 right-1 size-5 rounded bg-black/60 p-0.5 text-white"
                aria-hidden
              />
              {i === 0 && (
                <span className="absolute left-1 top-1 rounded-full bg-warning px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                  Main
                </span>
              )}
              <button
                type="button"
                aria-label={`Remove image ${i + 1}`}
                onClick={() => onChange(value.filter((_, j) => j !== i))}
                className="absolute right-1 top-1 rounded-full bg-danger p-1 text-white hover:bg-danger/80"
              >
                <X className="size-3" />
              </button>
              <div className="flex justify-between bg-surface p-1">
                <button
                  type="button"
                  aria-label={`Move image ${i + 1} left`}
                  disabled={i === 0}
                  onClick={() => move(i, i - 1)}
                  className="rounded p-1 hover:bg-surface-muted disabled:opacity-30"
                >
                  <ArrowLeft className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label={`Move image ${i + 1} right`}
                  disabled={i === value.length - 1}
                  onClick={() => move(i, i + 1)}
                  className="rounded p-1 hover:bg-surface-muted disabled:opacity-30"
                >
                  <ArrowRight className="size-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {value.length > 1 && (
        <p className="flex items-center gap-2 rounded-md bg-primary/10 p-3 text-sm text-primary">
          <Info className="size-4 shrink-0" aria-hidden /> Drag images to reorder. First image will
          be the main display image.
        </p>
      )}
    </div>
  );
}
