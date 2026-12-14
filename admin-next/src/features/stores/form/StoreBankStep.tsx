"use client";

import { useQuery } from "@tanstack/react-query";
import { useFormContext, useWatch } from "react-hook-form";
import { INDIA_COUNTRY_ID } from "@/core/config/country";
import { Field } from "@/shared/forms/Field";
import { StateSelect } from "@/shared/reference/ReferenceSelects";
import { Input } from "@/shared/ui/Input";
import { NativeSelect } from "@/shared/ui/NativeSelect";
import { fetchAccountTypes, fetchBanks, STORE_FORM_KEY } from "./storeFormApi";
import type { StoreFormValues } from "./storeForm";

/**
 * Step 3: where the store's money goes. The country is India; the bank's address has two lines (the second optional),
 * a city and a state, and the ABA number is optional.
 */
export function StoreBankStep() {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<StoreFormValues>();
  const banks = useQuery({
    queryKey: [STORE_FORM_KEY, "banks", INDIA_COUNTRY_ID],
    queryFn: ({ signal }) => fetchBanks(INDIA_COUNTRY_ID, signal),
  });
  const types = useQuery({
    queryKey: [STORE_FORM_KEY, "account-types", INDIA_COUNTRY_ID],
    queryFn: ({ signal }) => fetchAccountTypes(INDIA_COUNTRY_ID, signal),
  });
  const [bank, accountType] = useWatch({ control, name: ["bank_name", "account_type"] });
  const bankKnown = (banks.data ?? []).some((b) => String(b.id) === bank);
  const typeKnown = (types.data ?? []).some((t) => String(t.id) === accountType);

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field label="Country">
        <NativeSelect wrapperClassName="block" disabled value="1" onChange={() => undefined}>
          <option value="1">India</option>
        </NativeSelect>
      </Field>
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
      <Field label="ABA Number (Optional)" error={errors.aba_number?.message}>
        <Input placeholder="ABA Number" {...register("aba_number")} />
      </Field>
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
          countryId={INDIA_COUNTRY_ID}
          placeholder="Select State"
          wrapperClassName="block"
          {...register("bank_state_id")}
        />
      </Field>
    </div>
  );
}
