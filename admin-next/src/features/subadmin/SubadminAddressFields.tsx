"use client";

import { Controller, useFormContext, useWatch } from "react-hook-form";
import { districtsOf, withCurrent, type Province } from "@/features/stores/form/places";
import { Field } from "@/shared/forms/Field";
import { useCountries, useStates } from "@/shared/reference/useReference";
import { Input } from "@/shared/ui/Input";
import { NativeSelect } from "@/shared/ui/NativeSelect";
import type { SubadminFormValues } from "./subadminForm";

const INDIA = "India";
const PANAMA = "Panama";

/**
 * The sub admin's country and address (Angular `add-subadmin`). The country is chosen from the list, and it decides
 * the rest: India asks for a state and a city, Panama for a province, a district, a township and a neighborhood, and any
 * other country for a free text region and city. Everything is stored as names, as the old data does.
 */
export function SubadminAddressFields() {
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = useFormContext<SubadminFormValues>();
  const countries = useCountries().data ?? [];
  const [country, state, city] = useWatch({ control, name: ["country", "state", "city"] });
  const countryId = countries.find((c) => c.name === country)?.id;
  const provinces = useStates(countryId).data as Province[] | undefined;
  const hasList = country === INDIA || country === PANAMA;
  const districts = withCurrent(
    districtsOf(provinces, String(provinces?.find((p) => p.name === state)?.id ?? "")).map(
      (d) => d.name,
    ),
    city,
  );

  const stateLabel =
    country === PANAMA ? "Province" : country === INDIA ? "State" : "State / Province / Region";
  const clear = () => {
    setValue("state", "");
    setValue("city", "");
    setValue("township", "");
    setValue("neighborhood", "");
  };

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field label="Country" required error={errors.country?.message}>
        <Controller
          control={control}
          name="country"
          render={({ field }) => (
            <NativeSelect
              wrapperClassName="block"
              name={field.name}
              value={field.value}
              onBlur={field.onBlur}
              onChange={(e) => {
                field.onChange(e.target.value);
                clear(); // the address of one country means nothing in another
              }}
            >
              <option value="">Select country</option>
              {field.value && !countries.some((c) => c.name === field.value) && (
                <option value={field.value}>{field.value}</option>
              )}
              {countries.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </NativeSelect>
          )}
        />
      </Field>

      <Field label={stateLabel} required error={errors.state?.message}>
        {hasList ? (
          <Controller
            control={control}
            name="state"
            render={({ field }) => (
              <NativeSelect
                wrapperClassName="block"
                name={field.name}
                value={field.value}
                onBlur={field.onBlur}
                onChange={(e) => {
                  field.onChange(e.target.value);
                  setValue("city", "");
                }}
              >
                <option value="">Select {stateLabel}</option>
                {field.value && !(provinces ?? []).some((p) => p.name === field.value) && (
                  <option value={field.value}>{field.value}</option>
                )}
                {(provinces ?? []).map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </NativeSelect>
            )}
          />
        ) : (
          <Input placeholder={stateLabel} {...register("state")} />
        )}
      </Field>

      <Field label={country === PANAMA ? "District" : "City"} required error={errors.city?.message}>
        {country === PANAMA ? (
          <Controller
            control={control}
            name="city"
            render={({ field }) => (
              <NativeSelect
                wrapperClassName="block"
                name={field.name}
                value={field.value}
                disabled={!state}
                onBlur={field.onBlur}
                onChange={(e) => field.onChange(e.target.value)}
              >
                <option value="">Select District</option>
                {districts.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </NativeSelect>
            )}
          />
        ) : (
          <Input placeholder="City" {...register("city")} />
        )}
      </Field>

      {country === PANAMA && (
        <>
          <Field label="Township" required error={errors.township?.message}>
            <Input placeholder="Township" {...register("township")} />
          </Field>
          <Field label="Neighborhood" required error={errors.neighborhood?.message}>
            <Input placeholder="Neighborhood" {...register("neighborhood")} />
          </Field>
        </>
      )}
    </div>
  );
}
