/** A same-site path such as /store/abc (not //host, which browsers treat as another site). */
export function isInternalPath(link: string) {
  return link.startsWith('/') && !link.startsWith('//') && !link.startsWith('/\\');
}

/** An absolute http(s) address; anything else (javascript:, data:, ...) is never followed. */
export function isWebUrl(link: string) {
  return /^https?:\/\//i.test(link);
}
