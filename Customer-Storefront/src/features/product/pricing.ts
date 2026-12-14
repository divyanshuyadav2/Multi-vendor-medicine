import type { AttributeGroup, ProductAttributeValue, ProductDetails, ProductVariant } from './types';

type PriceSource = Pick<ProductDetails, 'price' | 'special_price' | 'discount' | 'discount_type'>;

/**
 * List price, selling price and "-N%" badge (Angular: applyProductPricing).
 * The API often sends special_price == price and leaves the discount to us.
 */
export function productPrice(source: PriceSource) {
  const list = Number.parseFloat(source.price) || 0;
  let sale = Number.parseFloat(source.special_price ?? '') || list;
  const discount = Number(source.discount) || 0;
  if (discount > 0 && sale >= list) {
    sale = source.discount_type === 1 ? list - (list * discount) / 100 : list - discount;
  }
  if (sale <= 0) sale = list;
  let percent = list > 0 ? Math.round(((list - sale) / list) * 100) : 0;
  if (percent <= 0 && source.discount_type === 1) percent = discount;
  return { list, sale, percent: Math.max(0, percent), discounted: sale < list };
}

export type StockState = { kind: 'unavailable' } | { kind: 'out' } | { kind: 'low'; left: number } | { kind: 'ok' };

const isOff = (status: unknown) => status === false || status === 0 || status === '0' || status === 'false';

/**
 * Stock message. The API reserves 5 units, so 5 or fewer counts as out of
 * stock and "only N left" counts down from 10 (same rule as Angular).
 */
export function stockState(status: unknown, stock: number | null | undefined): StockState {
  if (isOff(status)) return { kind: 'unavailable' };
  const units = Number(stock ?? 0);
  if (units <= 5) return { kind: 'out' };
  if (units <= 10) return { kind: 'low', left: units - 5 };
  return { kind: 'ok' };
}

export function quantityLimits(product: ProductDetails, variantStock?: number | null) {
  const min = (product.min_quantity ?? 0) > 0 ? product.min_quantity! : (product.quantity ?? 0) > 0 ? product.quantity! : 1;
  const available = Math.max(0, Number(variantStock ?? product.total_quantity ?? 0) - 5);
  const max = (product.max_quantity ?? 0) > 0 ? product.max_quantity! : available > 0 ? available : 100;
  return { min, max: Math.max(min, max) };
}

/** Attribute values grouped by attribute, duplicates removed, in API order. */
export function attributeGroups(values: ProductAttributeValue[] = []): AttributeGroup[] {
  const groups = new Map<number, AttributeGroup>();
  for (const value of values) {
    const group = groups.get(value.attribute_id) ?? { id: value.attribute_id, name: value.attribute_name, values: [] };
    if (!group.values.some((v) => v.attribute_value_id === value.attribute_value_id)) group.values.push(value);
    groups.set(value.attribute_id, group);
  }
  return [...groups.values()];
}

/** Product fields with the chosen variant's non-empty fields on top. */
export function withVariant(product: ProductDetails, variant: ProductVariant | null): ProductDetails {
  if (!variant) return product;
  const pick = <K extends keyof ProductVariant>(key: K) => (variant[key] ? variant[key] : undefined);
  return {
    ...product,
    product_name: pick('product_name') ?? product.product_name,
    description: pick('description') ?? product.description,
    specification: pick('specification') ?? product.specification,
    price: pick('price') ?? product.price,
    special_price: pick('special_price') ?? product.special_price,
    discount: variant.discount ?? product.discount,
    discount_type: variant.discount_type ?? product.discount_type,
    total_quantity: variant.quantity ?? product.total_quantity,
    status: variant.status ?? product.status,
    gallery: variant.images?.length ? variant.images : product.gallery,
  };
}
