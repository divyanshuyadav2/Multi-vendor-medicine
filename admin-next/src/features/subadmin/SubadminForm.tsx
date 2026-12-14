"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { useSessionStore } from "@/core/auth";
import { PersonFields, PersonStatus } from "@/features/people/PersonFields";
import { SubadminAddressFields } from "./SubadminAddressFields";
import { Field } from "@/shared/forms/Field";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { PageTitle } from "@/shared/layout/PageTitle";
import { notify } from "@/shared/notify/notifier";
import { Button } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { Input } from "@/shared/ui/Input";
import { Loader } from "@/shared/ui/Loader";
import { NativeSelect } from "@/shared/ui/NativeSelect";
import { fetchSubadmin, saveSubadmin, saveSubadminDraft, SUBADMIN_KEY } from "./api";
import {
  buildSubadminPayload,
  draftProblems,
  emptySubadmin,
  ID_TYPES,
  subadminSchema,
  valuesFromSubadmin,
  type SubadminFormValues,
} from "./subadminForm";

/** Add (no id) or edit (with the person's user id) a sub admin. India's and Panama's old forms had the same fields. */
export function SubadminForm({ subadminId }: { subadminId?: number }) {
  const signedIn = useSessionStore((s) => s.user !== null);
  return signedIn ? <SubadminFormBody subadminId={subadminId} /> : <Loader />;
}

function SubadminFormBody({ subadminId }: { subadminId?: number }) {
  const router = useRouter();
  const editing = subadminId !== undefined;
  const countryId = useSessionStore((s) => s.user?.country_id) ?? 1;
  /** The draft a new sub admin was saved as, so saving again changes it instead of adding another. */
  const [draftId, setDraftId] = useState<number | null>(null);

  const methods = useForm<SubadminFormValues>({
    resolver: zodResolver(subadminSchema),
    mode: "onChange", // an error goes away as soon as the field is filled in
    defaultValues: emptySubadmin(countryId),
  });
  const {
    register,
    reset,
    getValues,
    handleSubmit,
    setError,
    formState: { errors },
  } = methods;

  const existing = useQuery({
    queryKey: [SUBADMIN_KEY, "one", subadminId],
    queryFn: ({ signal }) => fetchSubadmin(subadminId!, signal),
    enabled: editing,
  });
  useEffect(() => {
    if (existing.data) reset(valuesFromSubadmin(existing.data, countryId));
  }, [existing.data, reset, countryId]);

  const save = useApiMutation({
    run: saveSubadmin,
    refresh: [[SUBADMIN_KEY]],
    onDone: () => router.push("/subadmin/subadmin-list"),
  });
  const draft = useApiMutation({
    run: saveSubadminDraft,
    refresh: [[SUBADMIN_KEY]],
    onDone: (response) => {
      if (response.user_id) setDraftId(response.user_id);
    },
  });

  const submit = handleSubmit(
    (values) =>
      save.mutate({
        id: subadminId ?? draftId ?? undefined,
        payload: buildSubadminPayload(values),
      }),
    () => notify.error("Please fill in the required fields"),
  );

  /** "Save for later": only an email is needed, and what is filled in must be valid. */
  function saveForLater() {
    const problems = draftProblems(getValues());
    if (problems.length > 0) {
      problems.forEach((p) => setError(p.field, { message: p.message }));
      return notify.error(problems[0].message);
    }
    draft.mutate(buildSubadminPayload(getValues(), { userId: subadminId ?? draftId ?? undefined }));
  }

  const title = editing ? "Edit Sub Admin" : "Add Sub Admin";
  const busy = save.isPending || draft.isPending || (editing && existing.isPending);
  return (
    <>
      {busy && <Loader />}
      <PageTitle
        title="Sub Admin"
        breadcrumbs={[
          { label: "Sub Admin", href: "/subadmin/subadmin-list" },
          { label: title, active: true },
        ]}
      />
      <Card>
        <CardBody className="space-y-6">
          <h2 className="text-base font-semibold">{title}</h2>
          {editing && existing.isSuccess && !existing.data ? (
            <p role="alert" className="text-danger">
              This sub admin was not found, or you do not have access to them.
            </p>
          ) : (
            <FormProvider {...methods}>
              <form noValidate onSubmit={(e) => e.preventDefault()} className="space-y-6">
                <PersonFields editing={editing} />

                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="ID Type" required error={errors.ID_type?.message}>
                    <NativeSelect wrapperClassName="block" {...register("ID_type")}>
                      <option value="">Select ID Type</option>
                      {ID_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </NativeSelect>
                  </Field>
                  <Field label="ID Number" required error={errors.ID_number?.message}>
                    <Input placeholder="ID Number" {...register("ID_number")} />
                  </Field>
                </div>

                <SubadminAddressFields />

                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Address Line 1" required error={errors.address_1?.message}>
                    <Input placeholder="Address Line 1" {...register("address_1")} />
                  </Field>
                  <Field label="Address Line 2" required error={errors.address_2?.message}>
                    <Input placeholder="Address Line 2" {...register("address_2")} />
                  </Field>
                </div>

                <PersonStatus />

                <div className="flex flex-wrap justify-end gap-3">
                  {!editing && (
                    <Button type="button" variant="outline" onClick={saveForLater} disabled={busy}>
                      Save for later
                    </Button>
                  )}
                  <Button type="button" onClick={submit} disabled={busy}>
                    Submit
                  </Button>
                </div>
              </form>
            </FormProvider>
          )}
        </CardBody>
      </Card>
    </>
  );
}
