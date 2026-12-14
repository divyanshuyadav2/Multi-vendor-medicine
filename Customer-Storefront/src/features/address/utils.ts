import type { Address, AvailabilityDay } from './types';

/** Keeps a saved value selectable when it isn't in the API's list. */
export function withCurrent(options: string[], current: string) {
  return current && !options.includes(current) ? [current, ...options] : options;
}

/** Country ids used by the API. */
export const INDIA_ID = '1';
export const PANAMA_ID = '2';

export const WEEK_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;

export interface DayAvailability {
  day: string;
  opening_time: string;
  closing_time: string;
  status: boolean;
}

/** Angular: every day open 09:00–17:00. */
export function defaultAvailability(): DayAvailability[] {
  return WEEK_DAYS.map((day) => ({
    day,
    opening_time: '09:00',
    closing_time: '17:00',
    status: true,
  }));
}

function toStatus(value: unknown) {
  return value === true || value === 1 || ['1', 'true', 'open'].includes(String(value).toLowerCase());
}

/**
 * Saved hours come back as `availability` or `availablity`, as an array or a
 * JSON string, or not at all. Always returns the seven days, saved values
 * laid over the defaults (same as Angular's normalizeAvailability).
 */
export function normalizeAvailability(address: Pick<Address, 'availability' | 'availablity'>): DayAvailability[] {
  let raw: unknown = address.availability ?? address.availablity ?? null;
  if (typeof raw === 'string') {
    try {
      raw = JSON.parse(raw);
    } catch {
      raw = null;
    }
  }
  const saved = Array.isArray(raw) ? (raw as Partial<AvailabilityDay>[]) : [];
  return defaultAvailability().map((def) => {
    const match = saved.find((d) => String(d?.day ?? '').toLowerCase() === def.day.toLowerCase());
    if (!match) return def;
    return {
      day: def.day,
      opening_time: match.opening_time ? String(match.opening_time).slice(0, 5) : def.opening_time,
      closing_time: match.closing_time ? String(match.closing_time).slice(0, 5) : def.closing_time,
      status: toStatus(match.status),
    };
  });
}

export function isDefaultAddress(address: Address) {
  return Number(address.is_default) === 1 || address.is_default === true;
}

export function stateNameOf(address: Address) {
  const state = address.state_name;
  if (!state) return '';
  return typeof state === 'string' ? state : (state.name ?? '');
}

export function neighbourhoodOf(address: Address) {
  return address.neighborhood ?? address.neighbourhood ?? '';
}

/** Angular's `titlecase` pipe. */
export function titleCase(value: string) {
  return value.replace(/\S+/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());
}

/** Phone length rules by calling code (Angular: getMobileValidators / phoneMaxLength). */
export function phoneRule(callingCode: string): { min: number; max: number } {
  const code = callingCode.replace(/\s/g, '').replace(/^\+?/, '+');
  if (code === '+507') return { min: 8, max: 8 };
  if (code === '+91') return { min: 10, max: 10 };
  return { min: 6, max: 14 };
}
