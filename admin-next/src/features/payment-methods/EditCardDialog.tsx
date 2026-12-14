"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { COUNTRIES } from "@/shared/data/countries";
import { Field } from "@/shared/forms/Field";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { Button } from "@/shared/ui/Button";
import { Combobox } from "@/shared/ui/Combobox";
import { Input } from "@/shared/ui/Input";
import { Modal } from "@/shared/ui/Modal";
import { NativeSelect } from "@/shared/ui/NativeSelect";
import { CARDS_KEY, updateCard } from "./api";
import type { SavedCard } from "./types";

const text = z.string().trim();
const thisYear = new Date().getFullYear();
const schema = z.object({
  name: text.min(1, "Cardholder name is required"),
  exp_month: z.coerce.number().int().min(1, "Month is required").max(12),
  exp_year: z.coerce
    .number()
    .int()
    .min(thisYear, "The card has expired")
    .max(thisYear + 30),
  line1: text.min(1, "Street address is required"),
  city: text.min(1, "City is required"),
  state: text.min(1, "State / Province / Region is required"),
  country: text.min(1, "Country is required"),
  postal_code: text.min(1, "Postcode, PIN or ZIP code is required"),
});
type Values = z.input<typeof schema>;

/** Edit a saved card: the cardholder, the expiry and the billing address (the number cannot change). */
export function EditCardDialog({ card, onClose }: { card: SavedCard; onClose: () => void }) {
  const address = card.billing_details?.address ?? {};
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<Values, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: card.name ?? "",
      exp_month: card.exp_month,
      exp_year: card.exp_year,
      line1: address.line1 ?? "",
      city: address.city ?? "",
      state: address.state ?? "",
      country: address.country ?? "",
      postal_code: address.postal_code ?? "",
    },
  });
  const save = useApiMutation({
    run: updateCard,
    refresh: [[CARDS_KEY]],
    successMessage: "Card updated successfully",
    feedback: "toast",
    onDone: onClose,
  });
  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      title={`Update Card Details (•••• ${card.last4})`}
      size="wide"
      footer={
        <>
          <Button type="button" size="sm" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="edit-card"
            size="sm"
            className="bg-sidebar text-white hover:bg-sidebar/90"
            disabled={save.isPending}
          >
            Update Card
          </Button>
        </>
      }
    >
      <form
        id="edit-card"
        noValidate
        onSubmit={handleSubmit((v) => save.mutate({ payment_method: card.id, ...v }))}
        className="grid gap-4 sm:grid-cols-2"
      >
        <Field label="Cardholder Name" required error={errors.name?.message}>
          <Input {...register("name")} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Expiry Month" required error={errors.exp_month?.message}>
            <NativeSelect wrapperClassName="block" {...register("exp_month")}>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>
                  {String(m).padStart(2, "0")}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Expiry Year" required error={errors.exp_year?.message}>
            <NativeSelect wrapperClassName="block" {...register("exp_year")}>
              {Array.from({ length: 31 }, (_, i) => thisYear + i).map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </NativeSelect>
          </Field>
        </div>
        <Field label="Street Address" required error={errors.line1?.message}>
          <Input {...register("line1")} />
        </Field>
        <Field label="City" required error={errors.city?.message}>
          <Input {...register("city")} />
        </Field>
        <Field label="State / Province / Region" required error={errors.state?.message}>
          <Input {...register("state")} />
        </Field>
        <Field label="Country" required error={errors.country?.message}>
          <Controller
            control={control}
            name="country"
            render={({ field }) => (
              <Combobox
                aria-label="Country"
                placeholder="Select country"
                options={COUNTRIES.map((c) => ({ value: c.code, label: c.name }))}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
        </Field>
        <Field label="Postcode, PIN or ZIP Code" required error={errors.postal_code?.message}>
          <Input {...register("postal_code")} />
        </Field>
      </form>
    </Modal>
  );
}
