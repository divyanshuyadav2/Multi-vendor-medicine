"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { useSessionStore } from "@/core/auth";
import { INDIA_NAME } from "@/core/config/country";
import { PhotoField } from "@/features/people/PhotoField";
import { Field } from "@/shared/forms/Field";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { Button } from "@/shared/ui/Button";
import { Input } from "@/shared/ui/Input";
import { profileSchema, userTypeLabel, type ProfileValues } from "./accountForm";
import { saveProfile } from "./api";

function Row({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 min-h-10 rounded-md border border-border bg-surface-muted px-3 py-2">
        {value || "-"}
      </dd>
    </div>
  );
}

/**
 * The person's own profile. The name and picture can be changed (a vendor's name stays as their legal name, so only
 * their picture can); the rest is shown as the server told it at sign-in. A staff member also sees the birthday,
 * gender and position.
 */
export function ProfileTab() {
  const user = useSessionStore((s) => s.user);
  const setUser = useSessionStore((s) => s.setUser);
  const methods = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    mode: "onTouched",
    defaultValues: {
      first_name: user?.first_name ?? "",
      last_name: user?.last_name ?? "",
      image:
        user?.image_name && user.profile_image
          ? { image_name: user.image_name, dir_name: user.dir_name ?? "", url: user.profile_image }
          : null,
    },
  });
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = methods;
  const save = useApiMutation({
    run: saveProfile,
    successMessage: "Profile updated successfully.",
    onDone: ({ profile }) => {
      const current = useSessionStore.getState().user;
      if (current) setUser({ ...current, ...profile });
    },
  });
  if (!user) return null;
  const staff = user.user_type === "staff";
  const vendor = user.user_type === "vendor";
  return (
    <FormProvider {...methods}>
      <form noValidate onSubmit={handleSubmit((v) => save.mutate(v))} className="space-y-6">
        <PhotoField required={false} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="First Name" required error={errors.first_name?.message}>
            <Input disabled={vendor} placeholder="First Name" {...register("first_name")} />
          </Field>
          <Field label="Last Name" required error={errors.last_name?.message}>
            <Input disabled={vendor} placeholder="Last Name" {...register("last_name")} />
          </Field>
        </div>
        {vendor && (
          <p className="text-xs text-muted">
            A vendor&apos;s name comes from the registration and cannot be changed here.
          </p>
        )}
        <dl className="grid gap-5 sm:grid-cols-2">
          <Row label="Email" value={user.email} />
          <Row label="User Type" value={userTypeLabel(user.user_type)} />
          <Row label="Phone Number" value={user.mobile} />
          <Row label="Country" value={INDIA_NAME} />
          {staff && <Row label="Date of Birth" value={user.dob} />}
          {staff && <Row label="Gender" value={user.gender} />}
          {staff && <Row label="Employee Position" value={user.employee_position_name} />}
        </dl>
        <Button
          type="submit"
          size="sm"
          className="bg-sidebar text-white hover:bg-sidebar/90"
          disabled={save.isPending}
        >
          Update Profile
        </Button>
      </form>
    </FormProvider>
  );
}
