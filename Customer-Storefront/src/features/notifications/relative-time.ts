import type { Language } from '@/i18n/config';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * "Just now", "5 min ago", "3 h ago", "2 d ago", then a short date, in the
 * current language. `t` translates the templates; `{n}` is filled in after.
 */
export function relativeTime(date: string | number | Date, t: (key: string) => string, language: Language, nowMs: number = Date.now()): string {
  const time = new Date(date).getTime();
  if (Number.isNaN(time)) return '';
  const elapsed = Math.max(0, nowMs - time);
  if (elapsed < MINUTE) return t('Just now');
  if (elapsed < HOUR) return t('{n} min ago').replace('{n}', String(Math.floor(elapsed / MINUTE)));
  if (elapsed < DAY) return t('{n} h ago').replace('{n}', String(Math.floor(elapsed / HOUR)));
  if (elapsed < 7 * DAY) return t('{n} d ago').replace('{n}', String(Math.floor(elapsed / DAY)));
  const sameYear = new Date(time).getFullYear() === new Date(nowMs).getFullYear();
  return new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short', ...(sameYear ? {} : { year: 'numeric' }) }).format(time);
}
