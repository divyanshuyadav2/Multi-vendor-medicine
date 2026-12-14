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
import { DOCUMENT_KINDS, type StoreFormValues } from "./storeForm";

/** What the file pickers offer: exactly the formats the labels list (the server accepts the same and nothing else). */
export const ACCEPT = ".jpg,.jpeg,.png,.tif,.tiff,.pdf";
const MAX_MB = 10;
/** The two papers India accepts as the store's identity document. */
export const IDENTITY_TYPES = ["Aadhar", "Voter card"] as const;

/** One paper of the store (statement, certificate, licence, bill): the files uploaded so far, and an upload button. */
export function DocumentRow({
  kind,
  label,
  incrementId,
  files,
  onChange,
  single = false,
}: {
  /** What the server stores the paper as ("license", "Aadhar"...). */
  kind: string;
  label: string;
  /** One file only: the upload button is hidden once there is one (India's identity paper). */
  single?: boolean;
  incrementId: string;
  files: StoreDocumentFile[];
  onChange: (files: StoreDocumentFile[]) => void;
}) {
  const confirm = useConfirm();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function pick(list: FileList | null) {
    const chosen = Array.from(list ?? []);
    if (input.current) input.current.value = "";
    setBusy(true);
    let next = files;
    for (const file of chosen) {
      if (file.size > MAX_MB * 1024 * 1024) {
        notify.toast.error(`${file.name} is larger than ${MAX_MB}MB`);
        continue;
      }
      try {
        next = [...next, await uploadStoreDocument(file, incrementId, kind)];
        onChange(next);
      } catch (error) {
        notify.toast.error(error);
      }
    }
    setBusy(false);
  }

  async function remove(file: StoreDocumentFile) {
    if (
      !(await confirm({ title: "Delete file", text: "Delete this file?", confirmText: "Delete" }))
    )
      return;
    try {
      await deleteStoreDocument(file.id);
      onChange(files.filter((f) => f.id !== file.id));
    } catch (error) {
      notify.toast.error(error);
    }
  }

  // as in the old form: a box for the paper, a wide round outlined button, and the files under it (dotted, with an X)
  return (
    <div className="rounded-sm border border-border p-3">
      <button
        type="button"
        disabled={busy}
        onClick={() => input.current?.click()}
        className="inline-flex w-full max-w-[25rem] items-center justify-center gap-2 rounded-full border border-heading bg-surface px-3 py-2.5 text-sm font-medium text-heading hover:bg-surface-muted disabled:opacity-60"
      >
        Upload {label}
        {busy && <Spinner />}
      </button>
      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        multiple={!single}
        hidden
        aria-label={`Upload ${label}`}
        onChange={(e) => void pick(e.target.files)}
      />
      {files.map((file) => (
        <div key={file.id} className="mt-1.5 flex max-w-[25rem] items-center gap-2">
          <div className="min-w-0 flex-1 border border-dotted border-heading bg-surface px-3 py-2.5 text-sm">
            <a
              href={file.url ?? undefined}
              target="_blank"
              rel="noreferrer"
              className="block truncate text-heading hover:underline"
            >
              {shownFileName(file.image_name) || "File"}
            </a>
          </div>
          <button
            type="button"
            aria-label={`Delete ${file.image_name}`}
            title="Delete"
            onClick={() => void remove(file)}
            className="shrink-0 px-2 py-2 text-sm font-medium text-danger hover:opacity-80"
          >
            X
          </button>
        </div>
      ))}
    </div>
  );
}

/** The four papers of a store. They are tied to the store by `incrementId`, so they can be uploaded before it is saved. */
export function StoreDocumentsField({
  incrementId,
  value,
  onChange,
}: {
  incrementId: string;
  value: StoreFormValues["documents"];
  onChange: (documents: StoreFormValues["documents"]) => void;
}) {
  return (
    <div className="space-y-3">
      {DOCUMENT_KINDS.map(({ kind, label }) => (
        <DocumentRow
          key={kind}
          kind={kind}
          label={label}
          incrementId={incrementId}
          files={value[kind]}
          onChange={(files) => onChange({ ...value, [kind]: files })}
        />
      ))}
    </div>
  );
}

/** The file name as the person knows it: the server puts a code in front of what they uploaded. */
export const shownFileName = (name: string | null | undefined) =>
  name?.replace(/^[0-9a-f]{8}_|^\d+_/, "") || "";

export const SINGLE_ACCEPT = ".pdf,.png,.tiff,.tif,.jpeg,.jpg";

/**
 * India's store paper as the old form had it: one box that shows the file's name, with a round arrow button on its right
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

/** India's identity paper: its type (Aadhar or Voter card), then the document box. Two fields, laid out by the form. */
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
