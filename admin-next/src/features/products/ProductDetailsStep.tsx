"use client";

import { useQuery } from "@tanstack/react-query";
import { useRef } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { Field } from "@/shared/forms/Field";
import { RichTextEditor } from "@/shared/forms/RichTextEditor";
import { Combobox } from "@/shared/ui/Combobox";
import { Input } from "@/shared/ui/Input";
import { Textarea } from "@/shared/ui/Textarea";
import { ImageGuidelines } from "@/shared/upload/ImageGuidelines";
import { ImageUploader } from "@/shared/upload/ImageUploader";
import { fetchDivisions, fetchSalts } from "@/features/medicine/api";
import { Switch } from "@/shared/ui/Switch";
import {
  fetchDiscountTypes,
  fetchStoreChoices,
  PRODUCT_FORM_KEY,
  uploadProductImage,
} from "./formApi";
import {
  discountProblem,
  isPercent,
  PRODUCT_CODE_TYPES,
  type ProductFormValues,
} from "./productSchema";
import type { ProductImage } from "./types";

/** How many pictures a product may have (the old product form allowed ten). */
const PRODUCT_IMAGES = 10;

/** Step 1: the product's details, price, stock, SEO text and pictures. */
export function ProductDetailsStep() {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<ProductFormValues>();
  const stores = useQuery({
    queryKey: [PRODUCT_FORM_KEY, "stores"],
    queryFn: ({ signal }) => fetchStoreChoices(signal),
  });
  const discounts = useQuery({
    queryKey: [PRODUCT_FORM_KEY, "discounts"],
    queryFn: ({ signal }) => fetchDiscountTypes(signal),
  });
  const divisions = useQuery({
    queryKey: [PRODUCT_FORM_KEY, "divisions"],
    queryFn: ({ signal }) => fetchDivisions(signal),
  });
  const salts = useQuery({
    queryKey: [PRODUCT_FORM_KEY, "salts"],
    queryFn: ({ signal }) => fetchSalts(signal),
  });
  // Pictures the uploader knows by address, so a reorder or removal maps back to name and folder.
  const known = useRef(new Map<string, ProductImage>());

  const [price, discount, discountType] = useWatch({
    control,
    name: ["price", "discount", "discount_type"],
  });
  const typeName = discounts.data?.find((d) => String(d.id) === discountType)?.discount_type;
  const discountError = discountProblem({
    discount,
    price,
    percent: isPercent(typeName),
    hasType: Boolean(discountType),
  });

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field label="Store Name" required error={errors.store_id?.message}>
        <Controller
          control={control}
          name="store_id"
          render={({ field }) => (
            <Combobox
              aria-label="Store Name"
              placeholder="Select Store"
              clearable
              options={(stores.data ?? []).map((x) => ({
                value: String(x.id),
                label: x.store_name,
              }))}
              value={field.value ?? ""}
              onChange={field.onChange}
            />
          )}
        />
      </Field>
      <Field label="Medicine Name" required error={errors.product_name?.message}>
        <Input placeholder="e.g. Dolo 650, Pan 40" {...register("product_name")} />
      </Field>
      <Field label="Brand / Marketer" error={errors.brand?.message}>
        <Input placeholder="e.g. Micro Labs, Alkem" {...register("brand")} />
      </Field>
      <Field label="Manufacturer" error={errors.manufacturer?.message}>
        <Input placeholder="Manufacturer name" {...register("manufacturer")} />
      </Field>
      <Field label="Division (Gastro, Cardio, etc.)" error={errors.division_id?.message}>
        <Controller
          control={control}
          name="division_id"
          render={({ field }) => (
            <Combobox
              aria-label="Division"
              placeholder="Select Division"
              clearable
              options={(divisions.data ?? []).map((d) => ({
                value: String(d.id),
                label: d.name,
              }))}
              value={field.value ?? ""}
              onChange={field.onChange}
            />
          )}
        />
      </Field>
      <Field label="Salt (Same Salt, Different Brands)" error={errors.salt_id?.message}>
        <Controller
          control={control}
          name="salt_id"
          render={({ field }) => (
            <Combobox
              aria-label="Salt"
              placeholder="Select Salt"
              clearable
              options={(salts.data ?? []).map((s) => ({
                value: String(s.id),
                label: s.name,
              }))}
              value={field.value ?? ""}
              onChange={field.onChange}
            />
          )}
        />
      </Field>
      <Field label="Composition / Ingredients" error={errors.composition?.message}>
        <Input placeholder="e.g. Paracetamol IP 650mg" {...register("composition")} />
      </Field>
      <Field label="Dosage Form" error={errors.dosage_form?.message}>
        <select
          className="h-10 w-full rounded-md border border-border bg-surface px-3 text-sm"
          {...register("dosage_form")}
        >
          <option value="Tablet">Tablet</option>
          <option value="Capsule">Capsule</option>
          <option value="Syrup">Syrup</option>
          <option value="Injection">Injection / Vial</option>
          <option value="Ointment">Ointment / Gel</option>
          <option value="Drops">Drops</option>
          <option value="Powder">Powder</option>
          <option value="Other">Other</option>
        </select>
      </Field>
      <Field label="HSN Code (GST)" error={errors.hsn_code?.message}>
        <Input placeholder="e.g. 3004" {...register("hsn_code")} />
      </Field>
      <Field label="MRP (₹)" error={errors.mrp?.message}>
        <Input placeholder="e.g. 120.00" {...register("mrp")} />
      </Field>
      <Field label="Prescription Required (Rx)">
        <Controller
          control={control}
          name="prescription_required"
          render={({ field }) => (
            <div className="flex h-10 items-center gap-2">
              <Switch label={field.value ? "Rx Required" : "OTC (No Rx)"} checked={field.value} onCheckedChange={field.onChange} />
              <span className="text-sm text-muted">
                {field.value ? "Rx Required" : "OTC (No Rx)"}
              </span>
            </div>
          )}
        />
      </Field>
      <Field label="SKU" required error={errors.product_sku?.message}>
        <Input placeholder="SKU" {...register("product_sku")} />
      </Field>
      <Field label="GTIN" required error={errors.gtin?.message}>
        <Input placeholder="GTIN" {...register("gtin")} />
      </Field>
      <Field label="MPN" required error={errors.mpn?.message}>
        <Input placeholder="MPN" {...register("mpn")} />
      </Field>
      <Field label="Product Code Type">
        <Controller
          control={control}
          name="product_code_type"
          render={({ field }) => (
            <Combobox
              aria-label="Product Code Type"
              placeholder="Select Product Code Type"
              clearable
              options={PRODUCT_CODE_TYPES.map((t) => ({ value: t, label: t }))}
              value={field.value ?? ""}
              onChange={field.onChange}
            />
          )}
        />
      </Field>
      <Field label="Tax on product (%)" error={errors.tax_on_product?.message}>
        <Input type="number" min="0" step="any" placeholder="Tax" {...register("tax_on_product")} />
      </Field>
      <Field label="Price" required error={errors.price?.message}>
        <Input type="number" min="1" step="any" placeholder="Price" {...register("price")} />
      </Field>
      <Field label="Keywords" hint="Separate keywords with commas">
        <Input placeholder="Keywords" {...register("keywords")} />
      </Field>
      <Field label="Discount type (Optional)">
        <Controller
          control={control}
          name="discount_type"
          render={({ field }) => (
            <Combobox
              aria-label="Discount type"
              placeholder="Discount type"
              clearable
              options={(discounts.data ?? []).map((x) => ({
                value: String(x.id),
                label: x.discount_type,
              }))}
              value={field.value ?? ""}
              onChange={field.onChange}
            />
          )}
        />
      </Field>
      <Field label="Discount (Optional)" error={discountError ?? undefined}>
        <Input type="number" min="0" step="any" placeholder="Discount" {...register("discount")} />
      </Field>
      <Field label="Quantity" required error={errors.quantity?.message}>
        <Input type="number" min="1" placeholder="Quantity" {...register("quantity")} />
      </Field>
      <Field label="Total Quantity" required error={errors.total_quantity?.message}>
        <Input type="number" min="1" placeholder="Total Quantity" {...register("total_quantity")} />
      </Field>
      <Field label="Meta Title" required error={errors.meta_title?.message}>
        <Input placeholder="Meta Title" {...register("meta_title")} />
      </Field>
      <Field label="Meta Description" required error={errors.meta_description?.message}>
        <Textarea rows={3} placeholder="Meta Description" {...register("meta_description")} />
      </Field>
      <Field
        label="Product Description"
        required
        error={errors.description?.message}
        className="sm:col-span-2"
      >
        <Controller
          control={control}
          name="description"
          render={({ field }) => (
            <RichTextEditor
              label="Product Description"
              placeholder="Description"
              value={field.value}
              onChange={field.onChange}
              invalid={!!errors.description}
            />
          )}
        />
      </Field>
      <Field
        label="Product Specification"
        required
        error={errors.specification?.message}
        className="sm:col-span-2"
      >
        <Controller
          control={control}
          name="specification"
          render={({ field }) => (
            <RichTextEditor
              label="Product Specification"
              placeholder="Specification"
              value={field.value}
              onChange={field.onChange}
              invalid={!!errors.specification}
            />
          )}
        />
      </Field>
      <div className="sm:col-span-2">
        <p className="mb-1 text-sm font-medium text-heading">
          Product Images <span className="text-danger">*</span>
        </p>
        <ImageGuidelines noun="Product" max={PRODUCT_IMAGES} />
        <Controller
          control={control}
          name="images"
          render={({ field }) => {
            field.value.forEach((image) => known.current.set(image.url, image));
            return (
              <ImageUploader
                value={field.value.map((i) => i.url)}
                maxFiles={PRODUCT_IMAGES}
                upload={async (file) => {
                  const image = await uploadProductImage(file);
                  known.current.set(image.url, image);
                  return image.url;
                }}
                onChange={(urls) =>
                  field.onChange(
                    urls.flatMap((url) => {
                      const image = known.current.get(url);
                      return image ? [image] : [];
                    }),
                  )
                }
              />
            );
          }}
        />
        {errors.images && (
          <p role="alert" className="mt-1 text-sm text-danger">
            {errors.images.message}
          </p>
        )}
      </div>
    </div>
  );
}
