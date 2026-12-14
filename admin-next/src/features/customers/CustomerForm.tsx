"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Controller, FormProvider, useForm } from "react-hook-form";
import { useSessionStore } from "@/core/auth";
import { PhotoField } from "@/features/people/PhotoField";
import { Field } from "@/shared/forms/Field";
import { PhoneInput } from "@/shared/forms/PhoneInput";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { PageTitle } from "@/shared/layout/PageTitle";
import { notify } from "@/shared/notify/notifier";
import { useStates } from "@/shared/reference/useReference";
import { Button } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { Input } from "@/shared/ui/Input";
import { Loader } from "@/shared/ui/Loader";
import { NativeSelect } from "@/shared/ui/NativeSelect";
import { Switch } from "@/shared/ui/Switch";
import { CUSTOMERS_KEY, fetchCustomer, saveCustomer } from "./api";
import { EmailCodeDialog } from "./EmailCodeDialog";
import {
  buildCustomerPayload,
  customerSchema,
  GENDERS,
  valuesFromCustomer,
  type CustomerFormValues,
} from "./customerForm";

const PANAMA = 2;

/** Edit a customer (Angular `user-edit`, one form for India and one for Panama, with the same fields but the address). */
export function CustomerForm({ customerId }: { customerId: number }) {
  const signedIn = useSessionStore((s) => s.user !== null);
  return signedIn ? <CustomerFormBody customerId={customerId} /> : <Loader />;
}

function CustomerFormBody({ customerId }: { customerId: number }) {
  const router = useRouter();
  const countryId = useSessionStore((s) => s.user?.country_id) ?? 1;
  const panama = countryId === PANAMA;
  const [yesterday] = useState(() => new Date(Date.now() - 86_400_000).toISOString().slice(0, 10));

  const methods = useForm<CustomerFormValues>({
    resolver: zodResolver(customerSchema),
    mode: "onChange", // an error goes away as soon as the field is filled in
  });
  const {
    register,
    control,
    reset,
    handleSubmit,
    formState: { errors },
  } = methods;

  const existing = useQuery({
    queryKey: [CUSTOMERS_KEY, "one", customerId],
    queryFn: ({ signal }) => fetchCustomer(customerId, signal),
  });
  useEffect(() => {
    if (existing.data) reset(valuesFromCustomer(existing.data, countryId));
  }, [existing.data, reset, countryId]);

  const states = useStates(countryId);
  // The new email waiting for its code; the rest of the form is already saved.
  const [confirming, setConfirming] = useState<string | null>(null);
  const goToList = () => router.push("/user-management/user-list");
  const save = useApiMutation({
    run: saveCustomer,
    refresh: [[CUSTOMERS_KEY]],
    onDone: (response) =>
      response.change_email ? setConfirming(methods.getValues("email")) : goToList(),
  });
  const submit = handleSubmit(
    (values) => save.mutate({ id: customerId, payload: buildCustomerPayload(values) }),
    () => notify.error("Please fill in the required fields"),
  );

  const busy = save.isPending || existing.isPending;
  return (
    <>
      {busy && <Loader />}
      <PageTitle
        title="User"
        breadcrumbs={[
          { label: "User Management", href: "/user-management/user-list" },
          { label: "Edit User", active: true },
        ]}
      />
      <Card>
        <CardBody className="space-y-6">
          <h2 className="text-base font-semibold">Edit User</h2>
          {existing.isSuccess && !existing.data ? (
            <p role="alert" className="text-danger">
              This user was not found, or you do not have access to them.
            </p>
          ) : (
            <FormProvider {...methods}>
              <form noValidate onSubmit={(e) => e.preventDefault()} className="space-y-6">
                <PhotoField required={false} />

                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="First Name" required error={errors.first_name?.message}>
                    <Input placeholder="First Name" {...register("first_name")} />
                  </Field>
                  <Field label="Last Name" required error={errors.last_name?.message}>
                    <Input placeholder="Last Name" {...register("last_name")} />
                  </Field>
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
                  <Field label="Date of Birth" required error={errors.dob?.message}>
                    <Input type="date" max={yesterday} {...register("dob")} />
                  </Field>
                  <Field
                    label="Email"
                    required
                    hint="A new email is confirmed with a code sent to it."
                    error={errors.email?.message}
                  >
                    <Input type="email" placeholder="Email" {...register("email")} />
                  </Field>
                  <Field label="Mobile" required error={errors.mobile?.message}>
                    <Controller
                      control={control}
                      name="calling_code"
                      render={({ field }) => (
                        <PhoneInput
                          dialCode={field.value}
                          onDialCodeChange={field.onChange}
                          maxLength={12}
                          placeholder="Phone Number"
                          {...register("mobile")}
                        />
                      )}
                    />
                  </Field>
                </div>

                <h3 className="text-base font-semibold">Default Address</h3>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Address">
                    <Input placeholder="Address" {...register("address")} />
                  </Field>
                  <Field label="Address Line 1">
                    <Input placeholder="Address Line 1" {...register("address_1")} />
                  </Field>
                  <Field label={panama ? "Province" : "State"}>
                    <NativeSelect wrapperClassName="block" {...register("state_id")}>
                      <option value="">Select {panama ? "Province" : "State"}</option>
                      {(states.data ?? []).map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </NativeSelect>
                  </Field>
                  <Field label={panama ? "District" : "City"}>
                    <Input placeholder={panama ? "District" : "City"} {...register("city")} />
                  </Field>
                  {panama ? (
                    <>
                      <Field label="Township">
                        <Input placeholder="Township" {...register("township")} />
                      </Field>
                      <Field label="Neighborhood">
                        <Input placeholder="Neighborhood" {...register("neighborhood")} />
                      </Field>
                    </>
                  ) : (
                    <Field label="Landmark">
                      <Input placeholder="Landmark" {...register("landmark")} />
                    </Field>
                  )}
                </div>

                <Controller
                  control={control}
                  name="active"
                  render={({ field }) => (
                    <div className="flex items-center gap-3">
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        label="Status"
                      />
                      <span>{field.value ? "Active" : "Inactive"}</span>
                    </div>
                  )}
                />

                <div className="flex justify-end">
                  <Button type="button" onClick={submit} disabled={busy}>
                    Submit
                  </Button>
                </div>
              </form>
            </FormProvider>
          )}
        </CardBody>
      </Card>
      <EmailCodeDialog
        customerId={customerId}
        email={confirming}
        onClose={() => {
          setConfirming(null);
          goToList();
        }}
      />
    </>
  );
}
