"use client";

import { CircleArrowRight } from "lucide-react";
import { useRef, useState } from "react";
import { Field } from "@/shared/forms/Field";
import { NativeSelect } from "@/shared/ui/NativeSelect";
import { useConfirm } from "@/shared/confirm/ConfirmProvider";
import { notify } from "@/shared/notify/notifier";
import { Spinner } from "@/shared/ui/Loader";
import { cn } from "@/shared/utils/cn";
import type { StoreDocumentFile } from "../types";
import { deleteStoreDocument, uploadStoreDocument } from "./storeFormApi";

const MAX_MB = 10;
/** The two papers accepted as the store's identity document. */
export const IDENTITY_TYPES = ["Aadhar", "Voter card"] as const;

/** The file name as the person knows it: the server puts a code in front of what they uploaded. */
export const shownFileName = (name: string | null | undefined) =>
  name?.replace(/^[0-9a-f]{8}_|^\d+_/, "") || "";

/** What the file picker offers: exactly the formats the label lists (the server accepts the same and nothing else). */
export const SINGLE_ACCEPT = ".pdf,.png,.tiff,.tif,.jpeg,.jpg";

/**
 * The store's identity paper as the old form had it: one box that shows the file's name, with a round arrow button on its right
 * that opens the file picker (the label lists the file types). Choosing another file replaces the one uploaded.
 */
export function SingleDocumentInput({
  kind,
  incrementId,
  files,
  onChange,
  error,
  disabled = false,
}: {
  kind: string;
  incrementId: string;
  files: StoreDocumentFile[];
  onChange: (files: StoreDocumentFile[]) => void;
  error?: string;
  /** Nothing can be picked yet (the document type is still to choose). */
  disabled?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const current = files[0];
  const name = shownFileName(current?.image_name);

  async function pick(list: FileList | null) {
    const file = list?.[0];
    if (input.current) input.current.value = "";
    if (!file) return;
    if (file.size > MAX_MB * 1024 * 1024) {
      notify.toast.error(`${file.name} is larger than ${MAX_MB}MB`);
      return;
    }
    setBusy(true);
    try {
      const uploaded = await uploadStoreDocument(file, incrementId, kind);
      onChange([uploaded]);
      // the new paper replaces the old one: the old one is removed once the new one is safe
      if (current) await deleteStoreDocument(current.id).catch(() => undefined);
    } catch (error) {
      notify.toast.error(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Field
      label="Store Document (*.png, *.tiff, *.tif, *.jpg, *.jpeg, and *.pdf)"
      required
      error={error}
    >
      <div className="flex">
        <button
          type="button"
          disabled={busy || disabled}
          onClick={() => input.current?.click()}
          className={cn(
            "flex h-10 min-w-0 flex-1 items-center rounded-l-md border border-input bg-surface px-3 text-left",
            !name && "text-muted",
          )}
        >
          <span className="truncate">{name || "Choose file"}</span>
        </button>
        <button
          type="button"
          disabled={busy || disabled}
          aria-label="Choose store document"
          title="Choose file"
          onClick={() => input.current?.click()}
          className="flex h-10 w-11 shrink-0 items-center justify-center rounded-r-md border border-l-0 border-input bg-surface-muted text-heading hover:bg-border"
        >
          {busy ? <Spinner /> : <CircleArrowRight className="size-5" aria-hidden />}
        </button>
        <input
          ref={input}
          type="file"
          accept={SINGLE_ACCEPT}
          hidden
          aria-label="Store Document"
          onChange={(e) => void pick(e.target.files)}
        />
      </div>
      {current?.url && (
        <a
          href={current.url}
          target="_blank"
          rel="noreferrer"
          className="mt-1 inline-block text-sm text-primary underline"
        >
          View file
        </a>
      )}
    </Field>
  );
}

/** The store's identity paper: its type (Aadhar or Voter card), then the document box. Two fields, laid out by the form. */
export function IdentityDocumentField({
  incrementId,
  type,
  onTypeChange,
  files,
  onFilesChange,
  typeError,
}: {
  incrementId: string;
  type: string;
  onTypeChange: (type: string) => void;
  files: StoreDocumentFile[];
  onFilesChange: (files: StoreDocumentFile[]) => void;
  typeError?: string;
}) {
  const confirm = useConfirm();

  /** The paper was uploaded as one type, so another type means uploading it again: the old file goes first. */
  async function changeType(next: string) {
    if (files.length > 0) {
      const ok = await confirm({
        title: "Change document type",
        text: "The uploaded document will be removed, and you will upload it again.",
        confirmText: "Change",
      });
      if (!ok) return;
      try {
        await Promise.all(files.map((f) => deleteStoreDocument(f.id)));
      } catch (error) {
        notify.toast.error(error);
        return;
      }
      onFilesChange([]);
    }
    onTypeChange(next);
  }

  return (
    <>
      <Field label="Document Type" required error={typeError}>
        <NativeSelect
          wrapperClassName="block"
          value={type}
          onChange={(e) => void changeType(e.target.value)}
        >
          <option value="">Document Type</option>
          {IDENTITY_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <SingleDocumentInput
        kind={type}
        disabled={!type}
        incrementId={incrementId}
        files={files}
        onChange={onFilesChange}
      />
    </>
  );
}
