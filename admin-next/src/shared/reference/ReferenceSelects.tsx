"use client";

import { NativeSelect } from "@/shared/ui/NativeSelect";
import { useStates, type RefOption } from "./useReference";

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
