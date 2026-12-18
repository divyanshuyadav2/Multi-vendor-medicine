"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { useConfirm } from "@/shared/confirm/ConfirmProvider";
import { buildProductPayload } from "./productPayload";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { PageTitle } from "@/shared/layout/PageTitle";
import { notify } from "@/shared/notify/notifier";
import { Button } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { Loader } from "@/shared/ui/Loader";
import { Stepper } from "@/shared/ui/Stepper";
import { PRODUCTS_KEY } from "./api";
import {
  fetchCategoryAttributes,
  fetchDiscountTypes,
  fetchProductForEdit,
  PRODUCT_FORM_KEY,
  saveProduct,
  saveProductDraft,
  unlinkAttribute,
} from "./formApi";
import { ProductAttributesStep, type AttributeSelection } from "./ProductAttributesStep";
import { ProductCategoryStep } from "./ProductCategoryStep";
import { ProductDetailsStep } from "./ProductDetailsStep";
import {
  DETAILS_FIELDS,
  discountProblem,
  minimumProblem,
  EMPTY_PRODUCT,
  isPercent,
  productSchema,
  type ProductFormValues,
} from "./productSchema";
import type { ProductForEdit } from "./types";

const NAVY = "bg-sidebar text-white hover:bg-sidebar/90";
const STEPS = ["Medicine Details", "Category"];

/** The form's values for an existing product. */
function valuesOf(p: ProductForEdit): ProductFormValues {
  const text = (v: string | number | null | undefined) =>
    v === null || v === undefined ? "" : String(v);
  return {
    store_id: text(p.store_id),
    product_name: text(p.product_name),
    product_sku: text(p.product_sku),
    brand: text(p.brand),
    manufacturer: text(p.manufacturer ?? p.brand),
    division_id: text(p.division_id),
    salt_id: text(p.salt_id),
    composition: text(p.composition),
    dosage_form: text(p.dosage_form) || "Tablet",
    prescription_required: Boolean(p.prescription_required),
    hsn_code: text(p.hsn_code),
    mrp: text(p.mrp),
    product_code_type: text(p.product_code_type),
    tax_on_product: text(p.tax_on_product),
    price: text(p.price),
    keywords: p.keywords.join(", "),
    discount_type: text(p.discount_type),
    discount: text(p.discount),
    quantity: text(p.quantity),
    total_quantity: text(p.total_quantity),
    meta_title: text(p.meta_title),
    meta_description: text(p.meta_description),
    description: text(p.description),
    specification: text(p.specification),
    images: p.gallery.map((g) => ({
      image_name: g.image_name,
      dir_name: g.dir_name ?? "",
      url: g.image_url ?? g.image_name,
    })),
    category: p.category
      ? { id: p.category.id, name: p.category.category_name, path: p.category_map }
      : null,
  };
}

/** Add (no id) or edit (with id) a product in three steps: details, category, attributes. */
export function ProductForm({ productId }: { productId?: number }) {
  const router = useRouter();
  const confirm = useConfirm();
  const editing = productId !== undefined;
  const [step, setStep] = useState(0);
  const [selection, setSelection] = useState<AttributeSelection | null>(null);
  /** The draft a new product was saved as, so "save for later" updates it instead of adding another. */
  const [draftId, setDraftId] = useState<number | null>(null);
  const methods = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: EMPTY_PRODUCT,
  });
  const { reset, control, trigger, getValues } = methods;

  const existing = useQuery({
    queryKey: [PRODUCT_FORM_KEY, "one", productId],
    queryFn: ({ signal }) => fetchProductForEdit(productId!, signal),
    enabled: editing,
  });
  useEffect(() => {
    if (existing.data) reset(valuesOf(existing.data));
  }, [existing.data, reset]);
  // When the page is left (or hidden while the app keeps it), the next visit starts on the first step again, as the
  // old wizard did, instead of on the step the last visit ended on.
  useEffect(
    () => () => {
      setStep(0);
      setSelection(null);
    },
    [productId],
  );

  const category = useWatch({ control, name: "category" });
  const discounts = useQuery({
    queryKey: [PRODUCT_FORM_KEY, "discounts"],
    queryFn: ({ signal }) => fetchDiscountTypes(signal),
  });
  const attributes = useQuery({
    queryKey: [PRODUCT_FORM_KEY, "attributes", category?.id, productId ?? null],
    queryFn: ({ signal }) => fetchCategoryAttributes(category!.id, productId, signal),
    enabled: (step === 2 || editing) && Boolean(category),
  });

  const save = useApiMutation({
    run: saveProduct,
    refresh: [[PRODUCTS_KEY], [PRODUCT_FORM_KEY]],
    onDone: () => {
      if (editing)
        setSelection(null); // show what the server now holds
      else router.push("/product/product-list");
    },
  });
  const draft = useApiMutation({
    run: saveProductDraft,
    refresh: [[PRODUCTS_KEY], [PRODUCT_FORM_KEY]],
    onDone: (response) => {
      if (response.product_id) setDraftId(response.product_id);
    },
  });
  const unlink = useApiMutation({
    run: unlinkAttribute,
    refresh: [[PRODUCT_FORM_KEY]],
    successMessage: "Attribute unlinked successfully",
  });

  async function goToCategory() {
    const valid = await trigger([...DETAILS_FIELDS]);
    const v = getValues();
    const problem = discountProblem({
      discount: v.discount,
      price: v.price,
      percent: isPercent(
        discounts.data?.find((d) => String(d.id) === v.discount_type)?.discount_type,
      ),
      hasType: Boolean(v.discount_type),
    }) ?? minimumProblem(v.quantity, v.total_quantity);
    if (problem) notify.error(problem);
    if (valid && !problem) setStep(1);
  }

  /** "Save changes" on an existing product: checks the details (as "Next" does) and the category, then saves. */
  async function saveChanges() {
    const valid = await trigger([...DETAILS_FIELDS]);
    const v = getValues();
    const problem = discountProblem({
      discount: v.discount,
      price: v.price,
      percent: isPercent(
        discounts.data?.find((d) => String(d.id) === v.discount_type)?.discount_type,
      ),
      hasType: Boolean(v.discount_type),
    }) ?? minimumProblem(v.quantity, v.total_quantity);
    if (problem) return notify.error(problem);
    if (!valid) return setStep(0);
    if (!v.category) return notify.error("Please select category");
    submit();
  }

  function goToAttributes() {
    if (category) setStep(2);
    else notify.error("Please select category");
  }

  const chosenAttributes = (): AttributeSelection =>
    selection ?? Object.fromEntries((attributes.data ?? []).map((a) => [a.id, a.selected]));

  function submit() {
    const v = getValues();
    if (!v.category) return;
    save.mutate({ id: productId, payload: buildProductPayload(v, chosenAttributes()) });
  }

  /** "Save for later": only a name and a store are needed; saving again updates the same draft. */
  async function saveForLater() {
    if (!(await trigger(["product_name", "store_id"]))) {
      const v = getValues();
      return notify.error(
        v.product_name.trim() ? "Please select store" : "Please enter product name",
      );
    }
    draft.mutate(
      buildProductPayload(getValues(), chosenAttributes(), {
        productId: productId ?? draftId ?? undefined,
      }),
    );
  }

  async function onUnlink(attributeId: number) {
    if (
      productId &&
      category &&
      (await confirm({
        title: "Unlink Attribute",
        text: "Unlink this attribute and all its values from this product?",
        confirmText: "Unlink",
      }))
    ) {
      unlink.mutate({ attribute_id: attributeId, product_id: productId, category_id: category.id });
    }
  }

  const title = editing ? "Edit Product" : "Add Product";
  /** "Save for later" is offered for new products and for products still saved as a draft. */
  const isDraft = !editing || existing.data?.status === 0;
  return (
    <>
      {(save.isPending ||
        draft.isPending ||
        unlink.isPending ||
        (editing && existing.isPending)) && <Loader />}
      <PageTitle
        title="Product"
        breadcrumbs={[
          { label: "Product", href: "/product/product-list" },
          { label: title, active: true },
        ]}
      />
      <Card>
        <CardBody className="space-y-6">
          <Stepper steps={STEPS} current={step} onStepClick={setStep} />
          {editing && existing.isSuccess && !existing.data ? (
            <p role="alert" className="text-danger">
              This product was not found, or you do not have access to it.
            </p>
          ) : (
            <FormProvider {...methods}>
              <form noValidate onSubmit={(e) => e.preventDefault()}>
                <div hidden={step !== 0}>
                  <ProductDetailsStep />
                </div>
                {step === 1 && <ProductCategoryStep onPicked={() => undefined} />}
                <div className="mt-6 flex flex-wrap justify-end gap-2">
                  {step > 0 && (
                    <Button type="button" className={NAVY} onClick={() => setStep(step - 1)}>
                      Previous
                    </Button>
                  )}
                  {isDraft && (
                    <Button
                      type="button"
                      className={NAVY}
                      onClick={saveForLater}
                      disabled={draft.isPending || save.isPending}
                    >
                      Save for later
                    </Button>
                  )}
                  {step < 1 && !isDraft && (
                    <Button
                      type="button"
                      className={NAVY}
                      onClick={saveChanges}
                      disabled={save.isPending || attributes.isFetching}
                    >
                      Save changes
                    </Button>
                  )}
                  {step === 0 && (
                    <Button type="button" className={NAVY} onClick={goToCategory}>
                      Next
                    </Button>
                  )}
                  {step === 1 && (
                    <Button
                      type="button"
                      className={NAVY}
                      onClick={saveChanges}
                      disabled={save.isPending}
                    >
                      Submit
                    </Button>
                  )}
                </div>
              </form>
            </FormProvider>
          )}
        </CardBody>
      </Card>
    </>
  );
}
