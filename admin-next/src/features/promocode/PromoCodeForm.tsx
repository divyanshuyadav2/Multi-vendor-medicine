"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Field } from "@/shared/forms/Field";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { PageTitle } from "@/shared/layout/PageTitle";
import { notify } from "@/shared/notify/notifier";
import { Button } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { Input } from "@/shared/ui/Input";
import { Loader } from "@/shared/ui/Loader";
import { NativeSelect } from "@/shared/ui/NativeSelect";
import { Switch } from "@/shared/ui/Switch";
import { Textarea } from "@/shared/ui/Textarea";
import {
  fetchPromoCode,
  fetchRecurrences,
  PROMOS_KEY,
  RECURRENCES_KEY,
  savePromoCode,
} from "./api";
import {
  buildPromoPayload,
  emptyPromo,
  isDaily,
  promoSchema,
  valuesFromPromo,
  windowChoices,
  type PromoFormValues,
} from "./promoForm";
import { ProductPicker } from "./ProductPicker";

const LIST = "/promocode/promocode-list";
const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in the viewer's own day

/** Add (no id) or edit a promo code. */
export function PromoCodeForm({ promoId }: { promoId?: number }) {
  const router = useRouter();
  const editing = promoId !== undefined;
  const {
    register,
    control,
    reset,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<PromoFormValues>({
    resolver: zodResolver(promoSchema),
    mode: "onChange", // an error goes away as soon as the field is filled in
    defaultValues: emptyPromo(""),
  });

  // The date is read in the browser (a server render would use the server's day), so it is set once mounted.
  useEffect(() => {
    if (!editing) setValue("start_date", today());
  }, [editing, setValue]);

  const existing = useQuery({
    queryKey: [PROMOS_KEY, "one", promoId],
    queryFn: ({ signal }) => fetchPromoCode(promoId!, signal),
    enabled: editing,
  });
  useEffect(() => {
    if (existing.data) reset(valuesFromPromo(existing.data));
  }, [existing.data, reset]);

  const recurrences = useQuery({
    queryKey: [RECURRENCES_KEY],
    queryFn: ({ signal }) => fetchRecurrences(signal),
  });

  const save = useApiMutation({
    run: savePromoCode,
    refresh: [[PROMOS_KEY]],
    onDone: () => router.push(LIST),
  });
  const submit = handleSubmit(
    (values) => save.mutate({ id: promoId, payload: buildPromoPayload(values) }),
    () => notify.error("Please fill in the required fields"),
  );

  const type = useWatch({ control, name: "type" });
  const recurrence = useWatch({ control, name: "recurrence" });
  const startDate = useWatch({ control, name: "start_date" });
  const days = windowChoices(recurrences.data ?? [], recurrence);
  const title = editing ? "Edit Promo Code" : "Add Promo Code";
  const busy = save.isPending || (editing && existing.isPending);

  return (
    <>
      {busy && <Loader />}
      <PageTitle
        title="Promo code"
        breadcrumbs={[
          { label: "Promo code", href: LIST },
          { label: title, active: true },
        ]}
      />
      <Card>
        <CardBody className="space-y-6">
          <h2 className="text-base font-semibold">{title}</h2>
          {editing && existing.isSuccess && !existing.data ? (
            <p role="alert" className="text-danger">
              This promo code was not found, or you do not have access to it.
            </p>
          ) : (
            <form noValidate onSubmit={(e) => e.preventDefault()} className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Name" required error={errors.name?.message}>
                  <Input {...register("name")} placeholder="Enter Promo Name" />
                </Field>
                <Field label="Promo Code" required error={errors.coupon_code?.message}>
                  <Input {...register("coupon_code")} placeholder="Promo Code" autoComplete="off" />
                </Field>
                <Field label="Description" error={errors.description?.message}>
                  <Textarea {...register("description")} rows={3} placeholder="Enter Description" />
                </Field>
                <Field label="Status">
                  <Controller
                    control={control}
                    name="status"
                    render={({ field }) => (
                      <div className="flex items-center gap-3 pt-2">
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          label="Promo code is active"
                        />
                        <span>{field.value ? "Active" : "Inactive"}</span>
                      </div>
                    )}
                  />
                </Field>
                <Field label="Promo Type" required error={errors.type?.message}>
                  <NativeSelect {...register("type")} wrapperClassName="w-full">
                    <option value="">Select Promo code type</option>
                    <option value="percentage">Percentage</option>
                    <option value="fixed">Fixed Amount</option>
                  </NativeSelect>
                </Field>
                <Field
                  label={type === "percentage" ? "Promo Value (%)" : "Promo Value"}
                  required
                  error={errors.value?.message}
                >
                  <Input
                    {...register("value")}
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    placeholder="Value"
                  />
                </Field>
                <Field label="Start Date" required error={errors.start_date?.message}>
                  <Input {...register("start_date")} type="date" />
                </Field>
                <Field label="End Date" error={errors.end_date?.message}>
                  <Input {...register("end_date")} type="date" min={startDate} />
                </Field>
                <Field label="Recurrence" hint="Leave empty if the promo code does not repeat.">
                  <NativeSelect
                    {...register("recurrence", {
                      onChange: (e) => {
                        const next = e.target.value as string;
                        if (!next || isDaily(next)) setValue("recurring_days", "");
                      },
                    })}
                    wrapperClassName="w-full"
                  >
                    <option value="">Does not repeat</option>
                    {(recurrences.data ?? []).map((r) => (
                      <option key={r.id} value={r.title}>
                        {r.title}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
                <Field
                  label="Recurring Days"
                  hint="How many days the promo code is active each time it repeats."
                  error={errors.recurring_days?.message}
                >
                  <NativeSelect
                    {...register("recurring_days")}
                    disabled={days.length === 0}
                    wrapperClassName="w-full"
                  >
                    <option value="">{days.length === 0 ? "Not needed" : "Select days"}</option>
                    {days.map((d) => (
                      <option key={d} value={String(d)}>
                        {d}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <Field
                  label="Max Amount"
                  hint={
                    type === "fixed"
                      ? "A fixed amount has no cap."
                      : "The most one order can be reduced by. Empty for no limit."
                  }
                  error={errors.max_value?.message}
                >
                  <Input
                    {...register("max_value")}
                    type="number"
                    min="0"
                    step="any"
                    disabled={type === "fixed"}
                    placeholder={type === "fixed" ? "NA" : "Max amount (empty for no limit)"}
                  />
                </Field>
                <Field
                  label="Max Frequency"
                  hint="How many times it can be used in all. Empty for no limit."
                  error={errors.max_frequency?.message}
                >
                  <Input {...register("max_frequency")} type="number" min="1" step="1" />
                </Field>
                <Field
                  label="Max Frequency per user"
                  hint="How many times one customer can use it. Empty for no limit."
                  error={errors.max_user_frequency?.message}
                >
                  <Input {...register("max_user_frequency")} type="number" min="1" step="1" />
                </Field>
              </div>

              <Field label="All Medicines" required error={errors.products?.message}>
                <Controller
                  control={control}
                  name="products"
                  render={({ field }) => (
                    <ProductPicker
                      value={field.value}
                      onChange={field.onChange}
                      invalid={Boolean(errors.products)}
                    />
                  )}
                />
              </Field>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="secondary" onClick={() => router.push(LIST)}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  className="bg-[#153450] hover:bg-[#153450]/90"
                  onClick={submit}
                  disabled={busy}
                >
                  {title}
                </Button>
              </div>
            </form>
          )}
        </CardBody>
      </Card>
    </>
  );
}
