"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Field } from "@/shared/forms/Field";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { Button } from "@/shared/ui/Button";
import { Input } from "@/shared/ui/Input";
import { changePassword } from "./api";
import { changePasswordSchema, type ChangePasswordValues } from "./accountForm";

const EMPTY: ChangePasswordValues = {
  current_password: "",
  password: "",
  password_confirmation: "",
};

/** Change the password: the current one, then the new one twice. */
export function SecurityTab() {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: EMPTY,
    mode: "onTouched",
  });
  const save = useApiMutation({
    run: changePassword,
    successMessage: "Password has been changed successfully.",
    onDone: () => reset(EMPTY),
  });

  return (
    <div className="overflow-hidden rounded-lg border border-border shadow-sm">
      <div className="flex items-end justify-between bg-primary/15">
        <div className="space-y-2 p-5 text-primary">
          <h5 className="text-base font-medium">Change Password!</h5>
          <p className="text-sm">Change-Password with Curemedz.</p>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/profile-img.png" alt="" className="h-28 w-auto" />
      </div>
      <div className="-mt-8 px-5">
        <span className="flex size-16 items-center justify-center rounded-full border-4 border-surface bg-surface-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/account-logo.svg" alt="" height={34} width={34} />
        </span>
      </div>
      <form
        noValidate
        onSubmit={handleSubmit((values) => save.mutate(values))}
        className="space-y-5 p-5"
      >
        <Field label="Current Password" required error={errors.current_password?.message}>
          <Input
            type="password"
            autoComplete="current-password"
            placeholder="Current Password"
            {...register("current_password")}
          />
        </Field>
        <Field
          label="New Password"
          required
          error={errors.password?.message}
          hint="At least 8 characters, with an uppercase letter, a lowercase letter, a number and a special character."
        >
          <Input
            type="password"
            autoComplete="new-password"
            placeholder="New Password"
            {...register("password")}
          />
        </Field>
        <Field label="Confirm Password" required error={errors.password_confirmation?.message}>
          <Input
            type="password"
            autoComplete="new-password"
            placeholder="Confirm Password"
            {...register("password_confirmation")}
          />
        </Field>
        <Button type="submit" disabled={save.isPending}>
          Change Password
        </Button>
      </form>
    </div>
  );
}
