"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Field } from "@/shared/forms/Field";
import { PhoneInput } from "@/shared/forms/PhoneInput";
import { matchPasswords, passwordSchema } from "@/shared/forms/password";
import { notify } from "@/shared/notify/notifier";
import { Button } from "@/shared/ui/Button";
import { Checkbox } from "@/shared/ui/Checkbox";
import { Input } from "@/shared/ui/Input";
import { Switch } from "@/shared/ui/Switch";
import { Textarea } from "@/shared/ui/Textarea";

const schema = z
  .object({
    email: z.string().min(1, "Email is required").email("Enter a valid email"),
    dial_code: z.string(),
    mobile: z.string().min(10, "Enter a 10 digit mobile number"),
    password: passwordSchema,
    confirm_password: z.string().min(1, "Confirm your password"),
    birthday: z.string().min(1, "Birthday is required"),
    notes: z.string().max(100, "Keep it under 100 characters"),
    terms: z.boolean().refine(Boolean, "Accept the terms to continue"),
    active: z.boolean(),
  })
  .refine(...matchPasswords("password", "confirm_password"));

type Values = z.infer<typeof schema>;

/** Every field is a <Field> + a control: label, required marker and error wiring come for free. */
export function FormDemo() {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { dial_code: "+91", active: true, terms: false, notes: "" },
  });

  return (
    <form
      noValidate
      onSubmit={handleSubmit(async () =>
        notify.success("Form details have been successfully updated."),
      )}
      className="grid gap-4 sm:grid-cols-2"
    >
      <Field label="Email" required error={errors.email?.message}>
        <Input type="email" {...register("email")} />
      </Field>
      <Field label="Mobile" required error={errors.mobile?.message} hint="Digits only">
        <Controller
          control={control}
          name="dial_code"
          render={({ field }) => (
            <PhoneInput
              dialCode={field.value}
              onDialCodeChange={field.onChange}
              maxLength={10}
              {...register("mobile")}
            />
          )}
        />
      </Field>
      <Field label="Password" required error={errors.password?.message}>
        <Input type="password" autoComplete="new-password" {...register("password")} />
      </Field>
      <Field label="Confirm password" required error={errors.confirm_password?.message}>
        <Input type="password" autoComplete="new-password" {...register("confirm_password")} />
      </Field>
      <Field label="Birthday" required error={errors.birthday?.message}>
        <Input type="date" {...register("birthday")} />
      </Field>
      <Field label="Notes" error={errors.notes?.message} className="sm:col-span-2">
        <Textarea {...register("notes")} />
      </Field>
      <div className="flex flex-wrap items-center gap-6 sm:col-span-2">
        <div>
          <Checkbox label="I accept the terms" {...register("terms")} />
          {errors.terms && (
            <p role="alert" className="text-xs text-danger">
              {errors.terms.message}
            </p>
          )}
        </div>
        <Controller
          control={control}
          name="active"
          render={({ field }) => (
            <label className="inline-flex items-center gap-2">
              <Switch label="Active" checked={field.value} onCheckedChange={field.onChange} />
              Active
            </label>
          )}
        />
      </div>
      <div className="sm:col-span-2">
        <Button type="submit" disabled={isSubmitting}>
          Save
        </Button>
      </div>
    </form>
  );
}
