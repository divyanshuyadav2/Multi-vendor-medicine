import { ROUTES } from '@/config/routes';
import type { ListItem, SearchProduct, ShoppingList } from './types';

/* ---------- lists page ---------- */

export const LIST_SORTS = [
  { value: 'lastAdded', label: 'Most recently added' },
  { value: 'asc_name', label: 'Name: A to Z' },
  { value: 'desc_name', label: 'Name: Z to A' },
  { value: 'mostItems', label: 'Items: Most to Least' },
  { value: 'leastItems', label: 'Items: Least to Most' },
] as const;

export type ListSort = (typeof LIST_SORTS)[number]['value'];

const itemCount = (list: ShoppingList) => Number.parseInt(String(list.item ?? 0), 10) || 0;

/** Angular ShoppingListComponent.sortBy: the primary list always stays first. */
export function sortListsBy(lists: ShoppingList[], sort: ListSort) {
  const compare: Record<ListSort, (a: ShoppingList, b: ShoppingList) => number> = {
    lastAdded: (a, b) => b.id - a.id,
    asc_name: (a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()),
    desc_name: (a, b) => b.name.toLowerCase().localeCompare(a.name.toLowerCase()),
    mostItems: (a, b) => itemCount(b) - itemCount(a),
    leastItems: (a, b) => itemCount(a) - itemCount(b),
  };
  return lists.slice().sort((a, b) => b.is_primary - a.is_primary || compare[sort](a, b));
}

/** "milk run" -> "Milk Run" (Angular's titlecase pipe). */
export function titleCase(value: string | null | undefined) {
  return (value ?? '').replace(/\S+/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());
}

/* ---------- items ---------- */

export const ITEM_SORTS = [
  { value: 'lastAdded', label: 'Most recently added' },
  { value: 'priceLow', label: 'Price: low to high' },
  { value: 'priceHigh', label: 'Price: high to low' },
  { value: 'priorityLow', label: 'Priority: low to high' },
  { value: 'priorityHigh', label: 'Priority: high to low' },
] as const;

export type ItemSort = (typeof ITEM_SORTS)[number]['value'];

const PRIORITY_RANK: Record<string, number> = { low: 1, medium: 2, high: 3 };

function pick<T>(...values: T[]) {
  return values.find((value) => value !== null && value !== undefined && value !== '') ?? null;
}

/** The notes on an item; the API has sent them under two names. */
export function itemNotes(item: ListItem) {
  return {
    priority: pick(item.shopping_list_priority, item.priority) as string | null,
    needs: pick(item.shopping_list_needs, item.needs),
    has: pick(item.shopping_list_has, item.has),
    comment: pick(item.shopping_list_comment, item.comment) as string | null,
  };
}

const toAmount = (value: unknown) => Number.parseFloat(String(value ?? '')) || 0;

/**
 * What an item costs. The API leaves `discount_price` empty for products with
 * no discount, so fall back to `price` (Angular printed the empty value as "₹").
 */
export function itemPrice(item: ListItem) {
  const original = toAmount(item.price);
  const discounted = toAmount(item.discount_price);
  const final = discounted > 0 ? discounted : original;
  return { final, original, hasDiscount: final < original };
}

const unitPrice = (item: ListItem) => itemPrice(item).final;

/** Angular WishlistComponent.filter: items without a priority go last when sorting by priority. */
export function sortItems(items: ListItem[], sort: ItemSort) {
  const rank = (item: ListItem) => PRIORITY_RANK[(itemNotes(item).priority ?? '').toLowerCase().trim()] ?? 0;
  const byPriority = (direction: 1 | -1) => (a: ListItem, b: ListItem) => {
    const ra = rank(a);
    const rb = rank(b);
    if (!ra || !rb) return (ra ? 0 : 1) - (rb ? 0 : 1);
    return (ra - rb) * direction;
  };
  const compare: Record<ItemSort, ((a: ListItem, b: ListItem) => number) | null> = {
    // "Most recently added" keeps the list's own order, so a drag shows as dropped.
    lastAdded: null,
    priceLow: (a, b) => unitPrice(a) - unitPrice(b),
    priceHigh: (a, b) => unitPrice(b) - unitPrice(a),
    priorityLow: byPriority(1),
    priorityHigh: byPriority(-1),
  };
  const sorter = compare[sort];
  return sorter ? items.slice().sort(sorter) : items;
}

/** Totals of the selected items (Angular recalcSelected). */
export function selectionTotals(items: ListItem[]) {
  const original = items.reduce((sum, item) => sum + itemPrice(item).original, 0);
  const total = items.reduce((sum, item) => sum + itemPrice(item).final, 0);
  return { count: items.length, original, total };
}

export const money = (value: number) => `₹${value.toFixed(2)}`;

/** "₹12.50" from the API's price strings. */
export const price = (value: string | number | null | undefined) => money(Number.parseFloat(String(value ?? 0)) || 0);

/* ---------- product search ---------- */

export const searchProductId = (product: SearchProduct) => Number(product.product_id ?? product.id);

/** discount_type 1 = percentage, 3 = fixed amount (Angular getFinalPrice). */
export function searchProductPrice(product: SearchProduct) {
  const base = Number(product.base_price) || 0;
  const discount = Number(product.discount) || 0;
  const type = Number(product.discount_type);
  let final = base;
  if (discount > 0 && type === 1) final = base - (base * discount) / 100;
  else if (discount > 0 && type === 3) final = base - discount;
  final = Math.max(final, 0);
  return {
    final,
    base,
    discountLabel: final < base ? (type === 1 ? `${discount}%` : money(discount)) : null,
  };
}

/* ---------- sharing ---------- */

export function shareUrl(listId: number, listName: string) {
  return `${window.location.origin}${ROUTES.sharedShoppingList(listId, listName || 'shopping-list')}`;
}
