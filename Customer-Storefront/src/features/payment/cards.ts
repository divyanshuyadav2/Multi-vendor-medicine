import type { SavedCard } from './types';

/** Remembered locally when the API doesn't flag the default card (Angular did the same). */
const DEFAULT_CARD_KEY = 'pantheia_default_payment_method_id';

export const isFlaggedDefault = (card: SavedCard) => card.is_default === true || card.is_default === 1 || card.is_default === '1';

export function readDefaultCardId() {
  try {
    return localStorage.getItem(DEFAULT_CARD_KEY);
  } catch {
    return null;
  }
}

export function storeDefaultCardId(id: string | null) {
  try {
    if (id) localStorage.setItem(DEFAULT_CARD_KEY, id);
  } catch {
    // Storage blocked: the API flag is still used.
  }
}

/** Forget the remembered default when that card is removed (Angular did). */
export function forgetDefaultCardId(id: string) {
  try {
    if (localStorage.getItem(DEFAULT_CARD_KEY) === id) localStorage.removeItem(DEFAULT_CARD_KEY);
  } catch {
    // Storage blocked: nothing remembered.
  }
}

/** The default card's id: the API flag first, then the one remembered locally (if still saved). */
export function resolveDefaultCardId(cards: SavedCard[]) {
  const flagged = cards.find(isFlaggedDefault);
  if (flagged) return flagged.id;
  const remembered = readDefaultCardId();
  return remembered && cards.some((card) => card.id === remembered) ? remembered : null;
}

/** Saved cards without duplicates (the API can list the same card twice). */
export function uniqueCards(cards: SavedCard[] = []) {
  const seen = new Set<string>();
  return cards.filter((card) => {
    const key = card.id || `${card.card?.brand}-${card.card?.last4}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
