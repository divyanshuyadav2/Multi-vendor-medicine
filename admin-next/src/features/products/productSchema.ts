import { z } from "zod";
import { requiredRichText } from "@/shared/forms/richTextSchema";

/** The names the discount types come with (rows of the `discounts` table, in English and Spanish). */
const PERCENT_NAMES = ["percent", "por ciento"];
export const isPercent = (name: string | undefined) =>
  PERCENT_NAMES.includes((name ?? "").toLowerCase());

const positive = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .refine((v) => Number(v) >= 1, `${label} must be at least 1`);

/** Everything the product form holds (the three steps share one form state). */
export const productSchema = z.object({
  store_id: z.string().min(1, "Store is required"),
  product_name: z.string().trim().min(1, "Product name is required"),
  product_sku: z.string().trim().min(1, "SKU is required"),
  brand: z.string().trim(),
  manufacturer: z.string().trim(),
  division_id: z.string(),
  salt_id: z.string(),
  composition: z.string().trim(),
  dosage_form: z.string().trim(),
  prescription_required: z.boolean(),
  hsn_code: z.string().trim(),
  mrp: z.string().trim(),
  product_code_type: z.string(),
  tax_on_product: z.string().trim(),
  price: positive("Price"),
  keywords: z.string().trim(), // comma separated
  discount_type: z.string(),
  discount: z.string().trim(),
  quantity: positive("Minimum order quantity"), // the storefront's smallest order, not the stock
  total_quantity: positive("Total quantity"),
  meta_title: z.string().trim().min(1, "Meta title is required"),
  meta_description: z.string().trim().min(1, "Meta description is required"),
  description: requiredRichText("Description", { max: 2000 }),
  specification: requiredRichText("Specification", { max: 2000 }),
  images: z
    .array(z.object({ image_name: z.string(), dir_name: z.string(), url: z.string() }))
    .min(1, "Please upload product images"),
  category: z.object({ id: z.number(), name: z.string(), path: z.array(z.string()) }).nullable(),
});
export type ProductFormValues = z.infer<typeof productSchema>;

/** The fields of step 1, checked before going to the category step. */
export const DETAILS_FIELDS = [
  "store_id",
  "product_name",
  "product_sku",
  "price",
  "quantity",
  "total_quantity",
  "meta_title",
  "meta_description",
  "description",
  "specification",
  "images",
] as const;

/** A customer cannot be asked to order more than there is. Returns a message, or null. */
export function minimumProblem(quantity: string, total: string): string | null {
  if (!quantity || !total) return null;
  return Number(quantity) > Number(total)
    ? "Minimum order quantity cannot be more than the total stock"
    : null;
}

/** The discount must make sense: at most 100 percent, or less than the price. Returns a message, or null. */
export function discountProblem(input: {
  discount: string;
  price: string;
  percent: boolean;
  hasType: boolean;
}): string | null {
  const discount = Number(input.discount);
  if (!input.hasType || !input.discount || Number.isNaN(discount) || discount <= 0) return null;
  if (input.percent) return discount > 100 ? "Discount cannot be more than 100%" : null;
  const price = Number(input.price);
  return !Number.isNaN(price) && discount >= price ? "Discount must be less than the price" : null;
}

export const EMPTY_PRODUCT: ProductFormValues = {
  store_id: "",
  product_name: "",
  product_sku: "",
  brand: "",
  manufacturer: "",
  division_id: "",
  salt_id: "",
  composition: "",
  dosage_form: "Tablet",
  prescription_required: false,
  hsn_code: "",
  mrp: "",
  product_code_type: "",
  tax_on_product: "",
  price: "",
  keywords: "",
  discount_type: "",
  discount: "",
  quantity: "1",
  total_quantity: "",
  meta_title: "",
  meta_description: "",
  description: "",
  specification: "",
  images: [],
  category: null,
};

export const PRODUCT_CODE_TYPES = ["GTIN", "UPC", "UPC-E", "EAN", "EAN-8", "JAN", "ISBN", "ISSN"];
