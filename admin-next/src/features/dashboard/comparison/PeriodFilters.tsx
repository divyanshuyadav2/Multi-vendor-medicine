"use client";

import { useMemo } from "react";
import { Field } from "@/shared/forms/Field";
import type { ComboboxOption } from "@/shared/ui/Combobox";
import { Combobox } from "@/shared/ui/Combobox";
import { MultiSelect } from "@/shared/ui/MultiSelect";
import { NativeSelect } from "@/shared/ui/NativeSelect";
import {
  useCategories,
  useCustomers,
  useDemographics,
  useDistricts,
  useProducts,
  useTownships,
  useVendors,
} from "./lookups";
import type { FilterState } from "./periods";

const asOptions = <T extends { id: number }>(rows: T[] | undefined, label: (row: T) => string) =>
  (rows ?? []).map((row) => ({ value: String(row.id), label: label(row) }));

const titleCase = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * The filters of one period. A list that depends on another (customers and products on the vendors, subcategories on
 * the category, townships on the district) starts again when what it depends on changes. Only an admin picks vendors:
 * a vendor's sales are theirs alone, whatever is asked.
 */
export function PeriodFilters({
  title,
  value,
  onChange,
  canPickVendors,
}: {
  title: string;
  value: FilterState;
  onChange: (patch: Partial<FilterState>) => void;
  canPickVendors: boolean;
}) {
  const vendors = useVendors(canPickVendors);
  const customers = useCustomers(value.vendorIds, !canPickVendors);
  const products = useProducts(value.vendorIds);
  const categories = useCategories("");
  const subcategories = useCategories(value.categoryId, Boolean(value.categoryId));
  const districts = useDistricts();
  const townships = useTownships(value.districtId);
  const demographics = useDemographics();

  // Two vendors can share a name (the old list showed "Afraz sheikh" three times), so those get their email too.
  const vendorOptions = useMemo(() => {
    const list = vendors.data ?? [];
    const seen = new Map<string, number>();
    for (const v of list) seen.set(v.name, (seen.get(v.name) ?? 0) + 1);
    return asOptions(list, (v) =>
      !v.name ? v.email : (seen.get(v.name) ?? 0) > 1 ? `${v.name} (${v.email})` : v.name,
    );
  }, [vendors.data]);
  const customerOptions = useMemo<ComboboxOption[]>(
    () =>
      (customers.data ?? []).map((c) => ({
        value: String(c.id),
        label: `${c.first_name} ${c.last_name}`.trim() || c.email,
        hint: c.email,
      })),
    [customers.data],
  );
  const productOptions = useMemo<ComboboxOption[]>(
    () =>
      (products.data ?? []).map((p) => ({
        value: String(p.id),
        label: p.product_name || p.gtin,
        hint: p.gtin || undefined,
      })),
    [products.data],
  );
  const categoryOptions = [
    { value: "", label: "All Categories" },
    ...asOptions(categories.data, (c) => c.category_name),
  ];
  const subcategoryOptions = [
    { value: "", label: "All Subcategories" },
    ...asOptions(subcategories.data, (c) => c.category_name),
  ];
  const districtOptions = [
    { value: "", label: "All Districts" },
    ...asOptions(districts.data, (d) => d.name),
  ];
  const townshipOptions = [
    { value: "", label: "All Townships" },
    ...asOptions(townships.data, (t) => t.name),
  ];

  return (
    <fieldset className="space-y-3 rounded-lg border border-border p-4">
      <legend className="px-1 text-sm font-semibold text-heading">{title}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {canPickVendors && (
          <Field label="Vendor">
            <MultiSelect
              options={vendorOptions}
              values={value.vendorIds}
              allLabel="All Vendors"
              // The customers and products are the ones of the chosen vendors, so they start again.
              onChange={(vendorIds) => onChange({ vendorIds, customerIds: [], productIds: [] })}
            />
          </Field>
        )}
        {/* As in the old admin: an admin narrows by vendor, a vendor by customer. */}
        {!canPickVendors && (
          <Field label="Customer">
            <MultiSelect
              options={customerOptions}
              values={value.customerIds}
              allLabel="All Customers"
              onChange={(customerIds) => onChange({ customerIds })}
            />
          </Field>
        )}
        <Field label="Category">
          <Combobox
            options={categoryOptions}
            value={value.categoryId}
            onChange={(categoryId) => onChange({ categoryId, subcategoryId: "" })}
            aria-label="Category"
            placeholder="All Categories"
          />
        </Field>
        <Field label="Subcategory">
          <Combobox
            options={subcategoryOptions}
            value={value.subcategoryId}
            onChange={(subcategoryId) => onChange({ subcategoryId })}
            aria-label="Subcategory"
            placeholder="All Subcategories"
            disabled={!value.categoryId}
          />
        </Field>
        <Field label="Products GTIN">
          <MultiSelect
            options={productOptions}
            values={value.productIds}
            allLabel="All Products"
            onChange={(productIds) => onChange({ productIds })}
          />
        </Field>
        <Field label="Age Group">
          <NativeSelect
            className="w-full"
            value={value.ageGroup}
            onChange={(e) => onChange({ ageGroup: e.target.value })}
          >
            <option value="">All</option>
            {(demographics.data?.age_groups ?? []).map((group) => (
              <option key={group} value={group}>
                {group}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Gender">
          <NativeSelect
            className="w-full"
            value={value.gender}
            onChange={(e) => onChange({ gender: e.target.value })}
          >
            <option value="">All</option>
            {(demographics.data?.genders ?? []).map((gender) => (
              <option key={gender} value={gender}>
                {titleCase(gender)}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="District">
          <Combobox
            options={districtOptions}
            value={value.districtId}
            onChange={(districtId) => onChange({ districtId, townshipId: "" })}
            aria-label="District"
            placeholder="All Districts"
          />
        </Field>
        <Field label="Township">
          <Combobox
            options={townshipOptions}
            value={value.townshipId}
            onChange={(townshipId) => onChange({ townshipId })}
            aria-label="Township"
            placeholder="All Townships"
            disabled={!value.districtId}
          />
        </Field>
      </div>
    </fieldset>
  );
}
