"use client";

import { NativeSelect } from "@/shared/ui/NativeSelect";
import { useCountries, useStates, type RefOption } from "./useReference";

type SelectProps = Omit<React.ComponentProps<typeof NativeSelect>, "children">;

function OptionsSelect({
  options,
  loading,
  placeholder,
  ...props
}: { options: RefOption[] | undefined; loading: boolean; placeholder: string } & SelectProps) {
  return (
    <NativeSelect disabled={loading || props.disabled} {...props}>
      <option value="">{loading ? "Loading..." : placeholder}</option>
      {options?.map((o) => (
        <option key={o.id} value={o.id}>
          {o.name}
        </option>
      ))}
    </NativeSelect>
  );
}

/** Port of `app-country`. Works with `register("country_id")`. Put it inside a <Field label="Country" required>. */
export function CountrySelect({
  placeholder = "Country",
  ...props
}: { placeholder?: string } & SelectProps) {
  const { data, isLoading } = useCountries();
  return <OptionsSelect options={data} loading={isLoading} placeholder={placeholder} {...props} />;
}

/** Port of `app-state`. Lists the states of `countryId`, and nothing until a country is chosen. */
export function StateSelect({
  countryId,
  placeholder = "State",
  ...props
}: { countryId: number | string | null | undefined; placeholder?: string } & SelectProps) {
  const { data, isLoading } = useStates(countryId);
  return (
    <OptionsSelect
      options={data}
      loading={Boolean(countryId) && isLoading}
      placeholder={placeholder}
      {...props}
    />
  );
}
