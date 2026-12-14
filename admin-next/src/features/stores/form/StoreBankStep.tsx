"use client";

import { useQuery } from "@tanstack/react-query";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { Field } from "@/shared/forms/Field";
import { StateSelect } from "@/shared/reference/ReferenceSelects";
import { useStates } from "@/shared/reference/useReference";
import { Input } from "@/shared/ui/Input";
import { NativeSelect } from "@/shared/ui/NativeSelect";
import { fetchAccountTypes, fetchBanks, STORE_FORM_KEY } from "./storeFormApi";
import { districtsOf, townshipsOf, withCurrent, type Province } from "./places";
import { PANAMA, type StoreFormValues } from "./storeForm";

/**
 * Step 3: where the store's money goes. India's form also shows the country and a state and leaves the second address
 * line and the ABA number optional; Panama's asks for the bank's district, township and neighborhood too.
 */
export function StoreBankStep({ countryId }: { countryId: number }) {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<StoreFormValues>();
  const panama = countryId === PANAMA;
  const banks = useQuery({
    queryKey: [STORE_FORM_KEY, "banks", countryId],
    queryFn: ({ signal }) => fetchBanks(countryId, signal),
  });
  const types = useQuery({
    queryKey: [STORE_FORM_KEY, "account-types", countryId],
    queryFn: ({ signal }) => fetchAccountTypes(countryId, signal),
  });
  const [bank, accountType] = useWatch({ control, name: ["bank_name", "account_type"] });
  const bankKnown = (banks.data ?? []).some((b) => String(b.id) === bank);
  const typeKnown = (types.data ?? []).some((t) => String(t.id) === accountType);

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      {!panama && (
        <Field label="Country">
          <NativeSelect wrapperClassName="block" disabled value="1" onChange={() => undefined}>
            <option value="1">India</option>
          </NativeSelect>
        </Field>
      )}
      <Field label="Bank" required error={errors.bank_name?.message}>
        <NativeSelect wrapperClassName="block" {...register("bank_name")}>
          <option value="">Bank</option>
          {/* an old store may hold the bank's name instead of its id */}
          {bank && !bankKnown && !/^\d+$/.test(bank) && <option value={bank}>{bank}</option>}
          {(banks.data ?? []).map((b) => (
            <option key={b.id} value={String(b.id)}>
              {b.bank_name}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <Field label="Account Holder Name" required error={errors.account_holder_name?.message}>
        <Input placeholder="Account Holder Name" {...register("account_holder_name")} />
      </Field>
      <Field label="Account Number" required error={errors.account_number?.message}>
        <Input placeholder="Account Number" {...register("account_number")} />
      </Field>
      <Field label="Account Type" required error={errors.account_type?.message}>
        <NativeSelect wrapperClassName="block" {...register("account_type")}>
          <option value="">Account Type</option>
          {accountType && !typeKnown && !/^\d+$/.test(accountType) && (
            <option value={accountType}>{accountType}</option>
          )}
          {(types.data ?? []).map((t) => (
            <option key={t.id} value={String(t.id)}>
              {t.bank_account_type}
            </option>
          ))}
        </NativeSelect>
      </Field>
      {!panama && (
        <Field label="ABA Number (Optional)" error={errors.aba_number?.message}>
          <Input placeholder="ABA Number" {...register("aba_number")} />
        </Field>
      )}
      {panama ? <PanamaBankAddress /> : <IndiaBankAddress countryId={countryId} />}
    </div>
  );
}

/** India's bank address: two lines, a city and a state. */
function IndiaBankAddress({ countryId }: { countryId: number }) {
  const {
    register,
    formState: { errors },
  } = useFormContext<StoreFormValues>();
  return (
    <>
      <Field label="Address Line 1" required error={errors.bank_address_1?.message}>
        <Input placeholder="Address Line 1" {...register("bank_address_1")} />
      </Field>
      <Field label="Address Line 2" error={errors.bank_address_2?.message}>
        <Input placeholder="Address Line 2" {...register("bank_address_2")} />
      </Field>
      <Field label="City" required error={errors.bank_city?.message}>
        <Input placeholder="City" {...register("bank_city")} />
      </Field>
      <Field label="State" required error={errors.bank_state_id?.message}>
        <StateSelect
          countryId={countryId}
          placeholder="Select State"
          wrapperClassName="block"
          {...register("bank_state_id")}
        />
      </Field>
    </>
  );
}

/**
 * Panama's bank address, in the old form's order: province, then the districts of that province, then the townships of
 * that district (each list holds only what the one before it allows), the neighborhood and the two street lines.
 */
function PanamaBankAddress() {
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = useFormContext<StoreFormValues>();
  const provinces = useStates(PANAMA).data as Province[] | undefined;
  const [stateId, district, township] = useWatch({
    control,
    name: ["bank_state_id", "bank_city", "bank_township"],
  });
  const districts = withCurrent(
    districtsOf(provinces, stateId).map((d) => d.name),
    district,
  );
  const townships = withCurrent(
    townshipsOf(provinces, stateId, district).map((t) => t.name),
    township,
  );
  return (
    <>
      <Field label="Province" required error={errors.bank_state_id?.message}>
        <Controller
          control={control}
          name="bank_state_id"
          render={({ field }) => (
            <NativeSelect
              wrapperClassName="block"
              name={field.name}
              value={field.value}
              onBlur={field.onBlur}
              onChange={(e) => {
                field.onChange(e.target.value);
                setValue("bank_city", "");
                setValue("bank_township", "");
              }}
            >
              <option value="">Select Province</option>
              {(provinces ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </NativeSelect>
          )}
        />
      </Field>
      <Field label="District" required error={errors.bank_city?.message}>
        <Controller
          control={control}
          name="bank_city"
          render={({ field }) => (
            <NativeSelect
              wrapperClassName="block"
              name={field.name}
              value={field.value}
              disabled={!stateId}
              onBlur={field.onBlur}
              onChange={(e) => {
                field.onChange(e.target.value);
                setValue("bank_township", "");
              }}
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
      </Field>
      <Field label="Township" required error={errors.bank_township?.message}>
        <Controller
          control={control}
          name="bank_township"
          render={({ field }) => (
            <NativeSelect
              wrapperClassName="block"
              name={field.name}
              value={field.value}
              disabled={!district}
              onBlur={field.onBlur}
              onChange={(e) => field.onChange(e.target.value)}
            >
              <option value="">Select Township</option>
              {townships.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </NativeSelect>
          )}
        />
      </Field>
      <Field label="Neighborhood" required error={errors.bank_neighborhood?.message}>
        <Input placeholder="Neighborhood" {...register("bank_neighborhood")} />
      </Field>
      <Field label="Street or Avenue" required error={errors.bank_address_1?.message}>
        <Input placeholder="Street or Avenue" {...register("bank_address_1")} />
      </Field>
      <Field
        label="Name of Building, Floor, Office No., etc."
        required
        error={errors.bank_address_2?.message}
      >
        <Input
          placeholder="Name of Building, Floor, Office No., etc."
          {...register("bank_address_2")}
        />
      </Field>
    </>
  );
}
