"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { RECURRENCES_KEY, fetchRecurrences } from "@/features/promocode/api";
import { ProductPicker } from "@/features/promocode/ProductPicker";
import { Field } from "@/shared/forms/Field";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { PageTitle } from "@/shared/layout/PageTitle";
import { notify } from "@/shared/notify/notifier";
import { Button } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { Checkbox } from "@/shared/ui/Checkbox";
import { Input } from "@/shared/ui/Input";
import { Loader } from "@/shared/ui/Loader";
import { NativeSelect } from "@/shared/ui/NativeSelect";
import { Switch } from "@/shared/ui/Switch";
import { fetchRecurringPromo, RECURRING_KEY, saveRecurringPromo } from "./api";
import {
  buildRecurringPayload,
  emptyRecurring,
  recurringSchema,
  valuesFromRecurring,
  type RecurringFormValues,
} from "./recurringForm";

const LIST = "/recurring-purchases/recurring-purchase-list";
const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in the viewer's own day

const TYPES = (
  <>
    <option value="">Select Recurring Purchase Type</option>
    <option value="percentage">Percentage</option>
    <option value="amount">Fixed Amount</option>
  </>
);

/** Add (no id) or edit a recurring promo. */
export function RecurringPromoForm({ promoId }: { promoId?: number }) {
  const router = useRouter();
  const editing = promoId !== undefined;
  const {
    register,
    control,
    reset,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<RecurringFormValues>({
    resolver: zodResolver(recurringSchema),
    mode: "onChange", // an error goes away as soon as the field is filled in
    defaultValues: emptyRecurring(""),
  });

  // The date is read in the browser (a server render would use the server's day), so it is set once mounted.
  useEffect(() => {
    if (!editing) setValue("start_date", today());
  }, [editing, setValue]);

  const existing = useQuery({
    queryKey: [RECURRING_KEY, "one", promoId],
    queryFn: ({ signal }) => fetchRecurringPromo(promoId!, signal),
    enabled: editing,
  });
  useEffect(() => {
    if (existing.data) reset(valuesFromRecurring(existing.data));
  }, [existing.data, reset]);

  const recurrences = useQuery({
    queryKey: [RECURRENCES_KEY],
    queryFn: ({ signal }) => fetchRecurrences(signal),
  });
  const options = recurrences.data ?? [];

  const save = useApiMutation({
    run: saveRecurringPromo,
    refresh: [[RECURRING_KEY]],
    onDone: () => router.push(LIST),
  });
  const submit = handleSubmit(
    (values) => save.mutate({ id: promoId, payload: buildRecurringPayload(values) }),
    () => notify.error("Please fill in the required fields"),
  );

  const chosen = useWatch({ control, name: "recurrence" });
  const title = editing ? "Edit Recurring Purchase" : "Add Recurring Purchase";
  const busy = save.isPending || (editing && existing.isPending);

  return (
    <>
      {busy && <Loader />}
      <PageTitle
        title="Recurring Purchase"
        breadcrumbs={[
          { label: "Recurring Purchase", href: LIST },
          { label: title, active: true },
        ]}
      />
      <Card>
        <CardBody className="space-y-6">
          <h2 className="text-base font-semibold">{title}</h2>
          {editing && existing.isSuccess && !existing.data ? (
            <p role="alert" className="text-danger">
              This recurring purchase was not found, or you do not have access to it.
            </p>
          ) : (
            <form noValidate onSubmit={(e) => e.preventDefault()} className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Recurring Purchase Name" required error={errors.name?.message}>
                  <Input {...register("name")} placeholder="Recurring Purchase Name" />
                </Field>
                <Field label="Start Date" required error={errors.start_date?.message}>
                  <Input {...register("start_date")} type="date" />
                </Field>
                <Field label="Select Recurring Purchase Type" required error={errors.type?.message}>
                  <NativeSelect {...register("type")} wrapperClassName="w-full">
                    {TYPES}
                  </NativeSelect>
                </Field>
                <Field label="Recurring Purchase Value" required error={errors.value?.message}>
                  <Input
                    {...register("value")}
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    placeholder="Recurring Purchase Value"
                  />
                </Field>
                <Field
                  label="Starting Recurring Purchase Type"
                  required
                  hint="What the first order gets."
                  error={errors.firsttype?.message}
                >
                  <NativeSelect {...register("firsttype")} wrapperClassName="w-full">
                    {TYPES}
                  </NativeSelect>
                </Field>
                <Field
                  label="Starting Recurring Purchase Value"
                  required
                  error={errors.firstvalue?.message}
                >
                  <Input
                    {...register("firstvalue")}
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    placeholder="Starting Recurring Purchase Value"
                  />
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
                          label="Recurring purchase is active"
                        />
                        <span>{field.value ? "Active" : "Inactive"}</span>
                      </div>
                    )}
                  />
                </Field>
              </div>

              <Field label="Purchase Recurrence" required error={errors.recurrence?.message}>
                <Controller
                  control={control}
                  name="recurrence"
                  render={({ field }) => (
                    <div className="space-y-2 rounded-md border border-border p-3">
                      {options.length === 0 ? (
                        <p className="text-sm text-muted">No recurrences yet.</p>
                      ) : (
                        <>
                          <Checkbox
                            label="All"
                            checked={options.every((o) => chosen.includes(o.id))}
                            onChange={(e) =>
                              field.onChange(e.target.checked ? options.map((o) => o.id) : [])
                            }
                          />
                          <ul className="grid gap-2 sm:grid-cols-3">
                            {options.map((o) => (
                              <li key={o.id}>
                                <Checkbox
                                  label={o.title}
                                  checked={field.value.includes(o.id)}
                                  onChange={(e) =>
                                    field.onChange(
                                      e.target.checked
                                        ? [...field.value, o.id]
                                        : field.value.filter((id) => id !== o.id),
                                    )
                                  }
                                />
                              </li>
                            ))}
                          </ul>
                        </>
                      )}
                    </div>
                  )}
                />
              </Field>

              <Field label="Select Medicines" required error={errors.products?.message}>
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
                <Button type="button" variant="primary" onClick={submit} disabled={busy}>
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
