import type { AttributeSelection } from "./ProductAttributesStep";
import type { ProductFormValues } from "./productSchema";
import type { ProductPayload } from "./types";

const numberOrBlank = (text: string): number | "" => (text.trim() === "" ? "" : Number(text));

/**
 * The request body for a product, from the form values and the ticked attribute values. A draft ("save for later")
 * may be half filled, so every number that is empty stays empty instead of becoming 0 or NaN.
 */
export function buildProductPayload(
  v: ProductFormValues,
  chosen: AttributeSelection,
  extra: { productId?: number } = {},
): ProductPayload {
  return {
    ...(extra.productId ? { product_id: extra.productId } : {}),
    store_id: Number(v.store_id),
    category_id: v.category?.id ?? "",
    product_name: v.product_name,
    product_sku: v.product_sku,
    gtin: v.gtin,
    mpn: v.mpn,
    brand: v.brand,
    manufacturer: v.manufacturer || v.brand,
    division_id: v.division_id ? Number(v.division_id) : "",
    salt_id: v.salt_id ? Number(v.salt_id) : "",
    composition: v.composition,
    dosage_form: v.dosage_form,
    prescription_required: v.prescription_required,
    hsn_code: v.hsn_code,
    mrp: v.mrp,
    product_code_type: v.product_code_type,
    tax_on_product: v.tax_on_product,
    price: v.price,
    product_keyword: v.keywords
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean),
    discount_type: v.discount_type ? Number(v.discount_type) : "",
    discount: numberOrBlank(v.discount),
    quantity: numberOrBlank(v.quantity),
    total_quantity: numberOrBlank(v.total_quantity),
    meta_title: v.meta_title,
    meta_description: v.meta_description,
    product_description: v.description,
    product_specification: v.specification,
    featured_image_name: v.images[0]?.image_name ?? "",
    featured_dir_name: v.images[0]?.dir_name ?? "",
    image_name: v.images.map((i) => ({ image_name: i.image_name, dir_name: i.dir_name })),
    product_attribute: Object.entries(chosen).flatMap(([attributeId, valueIds]) =>
      valueIds.map((valueId) => ({
        attribute_id: Number(attributeId),
        attribute_value_id: valueId,
      })),
    ),
  };
}
