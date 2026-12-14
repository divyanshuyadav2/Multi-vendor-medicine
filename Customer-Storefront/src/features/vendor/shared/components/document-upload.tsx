'use client';

import { useRef, useState, type ChangeEvent } from 'react';
import Image from 'next/image';
import { Spinner } from '@/components/ui/spinner';
import { useT } from '@/i18n/i18n-provider';
import { errorMessage } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { notify } from '@/lib/notify';
import { fileHash, forgetHash, hasSameContent, rememberHash } from '../document-fingerprint';
import { useDeleteVendorDocument, useUploadVendorDocument } from '../hooks';
import type { VendorDocument, VendorDocumentType } from '../types';

const MAX_DOCUMENTS_PER_TYPE = 5;
/** Panama accepts files up to 5 MB, India up to 10 MB. */
export type MaxFileMb = 5 | 10;
/** "jpeg,jpg" need their dots, or browsers ignore them and JPEGs can't be picked. */
const ACCEPTED_FILES = '.pdf,.png,.tiff,.tif,.jpeg,.jpg';

/**
 * Compares a saved name with a picked one the way the server stores them: it may send a path and
 * renames "images (2).JPG" to "images_2.jpg", so compare the last segment with each run of symbols
 * in the name turned into one "_", ignoring case.
 */
const fileKey = (name: string) => {
  const base = name.split(/[\\/]/).pop()!.trim().toLowerCase();
  const dot = base.lastIndexOf('.');
  const [stem, ext] = dot > 0 ? [base.slice(0, dot), base.slice(dot + 1)] : [base, ''];
  return `${stem.replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_+|_+$/g, '')}.${ext}`;
};

interface DocumentUploadProps {
  userId: string | null;
  type: VendorDocumentType;
  /** Already translated button text, e.g. "Upload utility bill". */
  label: string;
  /** Uploaded files of this type (get-documents). */
  documents: VendorDocument[];
  /** Server count of this type, used for the 5-file limit. */
  count: number;
  /** Opens the criteria popup for this type. */
  onShowInstructions: () => void;
  /** Largest accepted file. */
  maxFileMb: MaxFileMb;
  className?: string;
}

/** One document type of the verification step: upload button, criteria icon and the uploaded files with a remove "X". */
export function DocumentUpload({ userId, type, label, documents, count, onShowInstructions, maxFileMb, className }: DocumentUploadProps) {
  const t = useT();
  const inputRef = useRef<HTMLInputElement>(null);
  const upload = useUploadVendorDocument(userId);
  const remove = useDeleteVendorDocument(userId);
  /** Names picked here, in case the server stores a file under another name. */
  const picked = useRef(new Set<string>());
  /** Reading the picked file to compare it with the uploaded ones. */
  const [checking, setChecking] = useState(false);
  const busy = checking || upload.isPending || remove.isPending;

  const rejectDuplicate = () => void notify.toast(t('This document is already uploaded.'), 'error');

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Reset so picking the same file again still fires a change.
    event.target.value = '';
    if (!file || busy) return;
    if (file.size > maxFileMb * 1024 * 1024) {
      void notify.toast(maxFileMb === 10 ? t('File size exceeds 10 MB.') : t('File size exceeds 5 MB'), 'error');
      return;
    }
    const key = fileKey(file.name);
    if (picked.current.has(key) || documents.some((document) => fileKey(document.filename) === key)) return rejectDuplicate();
    if (count >= MAX_DOCUMENTS_PER_TYPE) {
      void notify.toast(t('You have reached the maximum limit to upload.'), 'error');
      return;
    }
    // The same file under another name: compare contents with this section's documents.
    setChecking(true);
    let hash: string | null = null;
    try {
      hash = await fileHash(file);
      if (await hasSameContent(documents, hash)) return rejectDuplicate();
    } catch {
      // Can't read it here (e.g. no Web Crypto on plain http): fall back to the name check.
    } finally {
      setChecking(false);
    }
    upload.mutate(
      { type, file },
      {
        onSuccess: (response) => {
          picked.current.add(key);
          if (hash) for (const document of response.added) rememberHash(document.id, hash);
          void notify.toast(response.message);
        },
        onError: (error) => void notify.toast(errorMessage(error), 'error'),
      },
    );
  };

  const onRemove = ({ id, filename }: VendorDocument) =>
    remove.mutate(id, {
      onSuccess: (response) => {
        // Once removed it may be uploaded again (unless another copy is still listed).
        picked.current.delete(fileKey(filename));
        forgetHash(id);
        void notify.toast(response.message);
      },
      onError: (error) => void notify.toast(errorMessage(error), 'error'),
    });

  return (
    <div className={cn('flex flex-wrap gap-[5px]', className)}>
      <input ref={inputRef} type="file" accept={ACCEPTED_FILES} onChange={(event) => void onFile(event)} className="hidden" />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        className="mt-[5px] inline-flex w-[400px] max-w-[calc(100%-35px)] cursor-pointer items-center justify-center gap-2 rounded-[25px] border border-black bg-white px-3 py-2.5 text-sm leading-5 text-black focus:outline-none disabled:cursor-wait max-[572px]:text-[11.7px]"
      >
        {label}
        {(checking || upload.isPending) && <Spinner className="size-4" />}
      </button>
      <button type="button" onClick={onShowInstructions} aria-label={t('Instructions')} className="relative top-4 h-[30px] cursor-pointer">
        <Image src="/images/vendor/alert.png" alt="" width={30} height={30} />
      </button>
      {documents.map((document) => (
        <div key={document.id} className="relative mt-[5px] w-[400px] max-w-[calc(100%-35px)] border border-dotted border-black bg-white px-3 py-2.5">
          <span className="break-all">{document.filename}</span>
          <button
            type="button"
            onClick={() => onRemove(document)}
            disabled={remove.isPending}
            aria-label={`${t('Remove')} ${document.filename}`}
            className="absolute top-1/2 -right-7 -translate-y-1/2 cursor-pointer text-lg text-[#f00] disabled:cursor-wait"
          >
            X
          </button>
        </div>
      ))}
    </div>
  );
}
