"use client";

import { Controller, useFormContext } from "react-hook-form";
import { INDIA_COUNTRY_ID, INDIA_NAME } from "@/core/config/country";
import { Field } from "@/shared/forms/Field";
import { useStates } from "@/shared/reference/useReference";
import { Input } from "@/shared/ui/Input";
import { NativeSelect } from "@/shared/ui/NativeSelect";
import type { SubadminFormValues } from "./subadminForm";

/**
 * The sub admin's address (Angular `add-subadmin`). Curemedz serves India only, so the country is fixed and the form
 * asks for a state from India's list and a city. Everything is stored as names, as the old data does.
 */
export function SubadminAddressFields() {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<SubadminFormValues>();
  const states = useStates(INDIA_COUNTRY_ID).data ?? [];

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field label="Country" required error={errors.country?.message}>
        <Input value={INDIA_NAME} readOnly disabled />
      </Field>

      <Field label="State" required error={errors.state?.message}>
        <Controller
          control={control}
          name="state"
          render={({ field }) => (
            <NativeSelect
              wrapperClassName="block"
              name={field.name}
              value={field.value}
              onBlur={field.onBlur}
              onChange={(e) => field.onChange(e.target.value)}
            >
              <option value="">Select State</option>
              {field.value && !states.some((p) => p.name === field.value) && (
                <option value={field.value}>{field.value}</option>
              )}
              {states.map((p) => (
                <option key={p.id} value={p.name}>
                  {p.name}
                </option>
              ))}
            </NativeSelect>
          )}
        />
      </Field>

      <Field label="City" required error={errors.city?.message}>
        <Input placeholder="City" {...register("city")} />
      </Field>
    </div>
  );
}
