import type { ProductImage } from "./types";

/** One line of the inventory form, as the screen edits it (numbers are text while typing). */
export interface InventoryLine {
  id: number | null;
  attributes: {
    attribute_id: number;
    attribute_name: string;
    attribute_value_id: number;
    attribute_value_name: string;
  }[];
  sku: string;
  price: string;
  special_price: string;
  quantity: string;
  total_quantity: string;
  status: boolean;
  images: ProductImage[];
}

/** A line as the API sends it. */
export interface InventoryLineData {
  id: number | null;
  attributes: InventoryLine["attributes"];
  sku: string;
  price: string;
  special_price: string;
  quantity: number | null;
  total_quantity: number | null;
  status: number;
  images: { image_name: string; dir_name: string | null; image_url: string | null }[];
}

export const lineKey = (line: Pick<InventoryLine, "attributes">) =>
  line.attributes.map((a) => `${a.attribute_id}:${a.attribute_value_id}`).join("|");

export const comboLabel = (line: Pick<InventoryLine, "attributes">) =>
  line.attributes.map((a) => `${a.attribute_name}: ${a.attribute_value_name}`).join(", ");

export function toLine(data: InventoryLineData): InventoryLine {
  const text = (v: number | string | null) => (v === null ? "" : String(v));
  return {
    id: data.id,
    attributes: data.attributes,
    sku: data.sku,
    price: data.price,
    special_price: data.special_price,
    quantity: text(data.quantity),
    total_quantity: text(data.total_quantity),
    status: data.status === 1,
    images: data.images.map((i) => ({
      image_name: i.image_name,
      dir_name: i.dir_name ?? "",
      url: i.image_url ?? i.image_name,
    })),
  };
}

const has = (v: string) => v.trim() !== "";

/**
 * A line the admin has started filling in. Only started lines are saved, so a product with 40 combinations does
 * not need all 40 filled (same rule as Angular): a picture, any stock or special price, an already saved line, or
 * a price other than the product's own.
 */
export function isStarted(line: InventoryLine, productPrice: string | null): boolean {
  return (
    line.images.length > 0 ||
    has(line.quantity) ||
    has(line.total_quantity) ||
    has(line.special_price) ||
    line.id !== null ||
    (has(line.price) && Number(line.price) !== Number(productPrice ?? ""))
  );
}

/** A started line must have a SKU, a price, a quantity and a total quantity, none of them negative. */
export function isInvalid(line: InventoryLine): boolean {
  const bad = (v: string) => !has(v) || Number(v) < 0 || Number.isNaN(Number(v));
  return !has(line.sku) || bad(line.price) || bad(line.quantity) || bad(line.total_quantity);
}

export function toPayload(line: InventoryLine) {
  return {
    id: line.id,
    attributes: line.attributes.map((a) => ({
      attribute_id: a.attribute_id,
      attribute_value_id: a.attribute_value_id,
    })),
    sku: line.sku.trim(),
    price: line.price,
    special_price: line.special_price,
    quantity: Number(line.quantity),
    total_quantity: Number(line.total_quantity),
    status: line.status ? 1 : 0,
    images: line.images.map((i) => ({ image_name: i.image_name, dir_name: i.dir_name })),
  };
}
