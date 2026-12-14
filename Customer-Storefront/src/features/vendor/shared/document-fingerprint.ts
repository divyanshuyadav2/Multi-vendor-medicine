import type { VendorDocument } from './types';

/**
 * Content fingerprints (SHA-256) of uploaded vendor documents, so the same file can't be uploaded
 * twice under another name. Kept per browser in localStorage by document id; for a document
 * uploaded elsewhere the file itself is fetched once from its `path` (when its host allows it).
 */
const STORAGE_KEY = 'vendor-document-hashes';

type HashStore = Record<string, string>;

function readStore(): HashStore {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as HashStore;
  } catch {
    return {};
  }
}

function writeStore(store: HashStore) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Storage full or blocked: the check then only covers what can be fetched.
  }
}

export async function fileHash(blob: Blob): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function rememberHash(id: number, hash: string) {
  writeStore({ ...readStore(), [id]: hash });
}

export function forgetHash(id: number) {
  const store = readStore();
  delete store[id];
  writeStore(store);
}

/** The saved document's fingerprint, or null when it isn't known and its file can't be read. */
async function documentHash(document: VendorDocument, store: HashStore): Promise<string | null> {
  if (store[document.id]) return store[document.id];
  if (!document.path || !/^https?:\/\//.test(document.path)) return null;
  try {
    const response = await fetch(document.path, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) return null;
    const hash = await fileHash(await response.blob());
    rememberHash(document.id, hash);
    return hash;
  } catch {
    return null;
  }
}

/** Whether one of `documents` has exactly the same content as `hash`. */
export async function hasSameContent(documents: VendorDocument[], hash: string): Promise<boolean> {
  const store = readStore();
  const hashes = await Promise.all(documents.map((document) => documentHash(document, store)));
  return hashes.includes(hash);
}
