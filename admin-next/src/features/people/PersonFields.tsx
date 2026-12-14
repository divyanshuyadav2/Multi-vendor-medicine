"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { fetchRoleChoices, ROLE_CHOICES_KEY } from "@/features/roles/api";
import { Field } from "@/shared/forms/Field";
import { PhoneInput } from "@/shared/forms/PhoneInput";
import { Combobox } from "@/shared/ui/Combobox";
import { Input } from "@/shared/ui/Input";
import { NativeSelect } from "@/shared/ui/NativeSelect";
import { Switch } from "@/shared/ui/Switch";
import { GENDERS, latestBirthday, phoneMaxDigits, type PersonValues } from "./personForm";
import { PhotoField } from "./PhotoField";

/**
 * The fields staff members and sub admins have in common: photo, name, gender, birthday, email (fixed once saved),
 * phone, job title, role and whether the person is switched on. A form puts its own fields around it.
 */
export function PersonFields({
  editing,
  stores,
}: {
  editing: boolean;
  /**
   * The staff form's order (as in the old form): name, gender and birthday; the affiliated stores (given here); position
   * and role; the on/off switch; then email and phone. Without it, the order the sub admin form uses.
   */
  stores?: React.ReactNode;
}) {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<PersonValues>();
  // a person must be at least 18 years old
  const [newestBirthday] = useState(() => latestBirthday());
  const callingCode = useWatch({ control, name: "calling_code" });
  const roles = useQuery({
    queryKey: [ROLE_CHOICES_KEY],
    queryFn: ({ signal }) => fetchRoleChoices(signal),
  });

  const firstName = (
    <Field label="First Name" required error={errors.first_name?.message}>
      <Input placeholder="First Name" {...register("first_name")} />
    </Field>
  );
  const lastName = (
    <Field label="Last Name" required error={errors.last_name?.message}>
      <Input placeholder="Last Name" {...register("last_name")} />
    </Field>
  );
  const gender = (
    <Field label="Gender" required error={errors.gender?.message}>
      <NativeSelect wrapperClassName="block" {...register("gender")}>
        <option value="">Select Gender</option>
        {GENDERS.map((g) => (
          <option key={g.value} value={g.value}>
            {g.label}
          </option>
        ))}
      </NativeSelect>
    </Field>
  );
  const birthday = (
    <Field label="Date of Birth" required error={errors.dob?.message}>
      <Input type="date" max={newestBirthday} {...register("dob")} />
    </Field>
  );
  const email = (
    <Field label="Email" required error={errors.email?.message}>
      <Input type="email" placeholder="Email" disabled={editing} {...register("email")} />
    </Field>
  );
  const phone = (
    <Field label="Phone Number" required error={errors.mobile?.message}>
      <Controller
        control={control}
        name="calling_code"
        render={({ field }) => (
          <PhoneInput
            dialCode={field.value}
            onDialCodeChange={field.onChange}
            placeholder="Phone Number"
            maxLength={phoneMaxDigits(callingCode)}
            {...register("mobile")}
          />
        )}
      />
    </Field>
  );
  const position = (
    <Field label="Employee Position" required error={errors.employee_position_name?.message}>
      <Input placeholder="Employee Position" {...register("employee_position_name")} />
    </Field>
  );
  const role = (
    <Field label="Role" required error={errors.role?.message}>
      <Controller
        control={control}
        name="role"
        render={({ field }) => (
          <Combobox
            aria-label="Role"
            options={roles.data ?? []}
            value={field.value}
            onChange={field.onChange}
            placeholder="Select Role"
            searchPlaceholder="Search role..."
            emptyText="No role found"
          />
        )}
      />
    </Field>
  );
  const grid = "grid gap-5 sm:grid-cols-2";

  if (stores !== undefined) {
    return (
      <>
        <PhotoField />
        <div className={grid}>
          {firstName}
          {lastName}
          {gender}
          {birthday}
        </div>
        {stores}
        <div className={grid}>
          {position}
          {role}
        </div>
        <PersonStatus />
        <div className={grid}>
          {email}
          {phone}
        </div>
      </>
    );
  }
  return (
    <>
      <PhotoField />
      <div className={grid}>
        {firstName}
        {lastName}
        {gender}
        {birthday}
        {email}
        {phone}
        {position}
        {role}
      </div>
    </>
  );
}

/** The on/off switch under the fields of a person. */
export function PersonStatus() {
  const { control } = useFormContext<PersonValues>();
  return (
    <Controller
      control={control}
      name="active"
      render={({ field }) => (
        <div className="flex items-center gap-3">
          <Switch checked={field.value} onCheckedChange={field.onChange} label="Status" />
          <span>{field.value ? "Active" : "Inactive"}</span>
        </div>
      )}
    />
  );
}
