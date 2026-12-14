/** "womens's CLOTHING" -> "Womens's Clothing" (Angular `titlecase` pipe). */
export function titleCase(value: string | null | undefined) {
  return (value ?? '').toLowerCase().replace(/(^|\s)\S/g, (char) => char.toUpperCase());
}

/** First letter for avatar fallbacks. */
export function initial(value: string | null | undefined) {
  const trimmed = (value ?? '').trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : '?';
}

/** Compact relative time: "now", "5m", "3h", "2d", "4w". */
export function timeAgo(date: string | number | Date, nowMs: number = Date.now()) {
  const time = new Date(date).getTime();
  if (Number.isNaN(time)) return '';
  const seconds = Math.max(0, Math.floor((nowMs - time) / 1000));
  if (seconds < 60) return 'now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d`;
  return `${Math.floor(seconds / 604800)}w`;
}

/** yyyy-mm-dd (UTC), e.g. for a date input's min/max. */
export function isoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

/** decodeURIComponent that returns the input unchanged instead of throwing on bad escapes. */
export function safeDecode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
