"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Controller, FormProvider, useForm } from "react-hook-form";
import { useSessionStore } from "@/core/auth";
import { PersonFields } from "@/features/people/PersonFields";
import { fetchStoreChoices, STORES_KEY } from "@/features/stores/api";
import { Field } from "@/shared/forms/Field";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { PageTitle } from "@/shared/layout/PageTitle";
import { notify } from "@/shared/notify/notifier";
import { Button } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { Loader } from "@/shared/ui/Loader";
import { MultiSelect } from "@/shared/ui/MultiSelect";
import { fetchStaffMember, saveStaff, saveStaffDraft, STAFF_KEY } from "./api";
import {
  buildStaffPayload,
  draftProblems,
  emptyStaff,
  staffSchema,
  valuesFromStaff,
  type StaffFormValues,
} from "./staffForm";

/** The old admin's `btn btn-primary`: solid navy (#153450). */
const NAVY = "bg-sidebar text-white hover:bg-sidebar/90";

/** What a staff form needs to run inside a window on another page (the store form's "Add Staff-Member"). */
export interface EmbeddedStaff {
  /** Called after a member is saved, with their user id: the window closes and the page refreshes its list. */
  onSaved: (userId?: number) => void;
  onCancel: () => void;
}

/** Add (no id) or edit (with the person's user id) a staff member; `embedded` shows it without the page frame. */
export function StaffForm({ staffId, embedded }: { staffId?: number; embedded?: EmbeddedStaff }) {
  const signedIn = useSessionStore((s) => s.user !== null);
  return signedIn ? <StaffFormBody staffId={staffId} embedded={embedded} /> : <Loader />;
}

function StaffFormBody({ staffId, embedded }: { staffId?: number; embedded?: EmbeddedStaff }) {
  const router = useRouter();
  const editing = staffId !== undefined;
  const country = useSessionStore((s) => s.user?.country_id);
  /** The draft a new member was saved as, so saving again changes it instead of adding another. */
  const [draftId, setDraftId] = useState<number | null>(null);

  const methods = useForm<StaffFormValues>({
    resolver: zodResolver(staffSchema),
    mode: "onChange", // an error goes away as soon as the field is filled in
    defaultValues: emptyStaff(country),
  });
  const { control, reset, getValues, handleSubmit, setError } = methods;

  const existing = useQuery({
    queryKey: [STAFF_KEY, "one", staffId],
    queryFn: ({ signal }) => fetchStaffMember(staffId!, signal),
    enabled: editing,
  });
  useEffect(() => {
    if (existing.data) reset(valuesFromStaff(existing.data, country));
  }, [existing.data, reset, country]);

  const stores = useQuery({
    queryKey: [STORES_KEY, "choices"],
    queryFn: ({ signal }) => fetchStoreChoices(signal),
  });

  const save = useApiMutation({
    run: saveStaff,
    refresh: [[STAFF_KEY]],
    onDone: (response) =>
      embedded
        ? embedded.onSaved(response.user_id)
        : router.push("/staff-member/staff-member-list"),
  });
  const draft = useApiMutation({
    run: saveStaffDraft,
    refresh: [[STAFF_KEY]],
    onDone: (response) => {
      if (response.user_id) setDraftId(response.user_id);
    },
  });

  const submit = handleSubmit(
    (values) =>
      save.mutate({ id: staffId ?? draftId ?? undefined, payload: buildStaffPayload(values) }),
    () => notify.error("Please fill in the required fields"),
  );

  /** "Save for later": only an email is needed, and what is filled in must be valid. */
  function saveForLater() {
    const problems = draftProblems(getValues());
    if (problems.length > 0) {
      problems.forEach((p) => setError(p.field, { message: p.message }));
      return notify.error(problems[0].message);
    }
    draft.mutate(buildStaffPayload(getValues(), { userId: staffId ?? draftId ?? undefined }));
  }

  const title = editing ? "Edit Staff-Member" : "Add Staff-Member";
  const busy = save.isPending || draft.isPending || (editing && existing.isPending);
  const form = (
    <>
      {editing && existing.isSuccess && !existing.data ? (
        <p role="alert" className="text-danger">
          This staff member was not found, or you do not have access to them.
        </p>
      ) : (
        <FormProvider {...methods}>
          <form noValidate onSubmit={(e) => e.preventDefault()} className="space-y-6">
            <PersonFields
              editing={editing}
              stores={
                <Field
                  label="Affiliated Stores"
                  hint="List the stores the staff member will work at."
                >
                  <Controller
                    control={control}
                    name="store_ids"
                    render={({ field }) => (
                      <MultiSelect
                        aria-label="Affiliated Stores"
                        options={(stores.data ?? []).map((s) => ({
                          value: String(s.id),
                          label: s.store_name,
                        }))}
                        values={field.value.map(String)}
                        onChange={(values) => field.onChange(values.map(Number))}
                        allLabel="Select Store"
                        chips
                        searchPlaceholder="Search store..."
                        emptyText="No stores found"
                      />
                    )}
                  />
                </Field>
              }
            />

            {/* as in the old form: small buttons from the left, Cancel in grey and the others in navy */}
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={
                  embedded
                    ? embedded.onCancel
                    : () => router.push("/staff-member/staff-member-list")
                }
              >
                Cancel
              </Button>
              {!editing && (
                <Button
                  type="button"
                  size="sm"
                  className={NAVY}
                  onClick={saveForLater}
                  disabled={busy}
                >
                  Save for later
                </Button>
              )}
              <Button type="button" size="sm" className={NAVY} onClick={submit} disabled={busy}>
                Submit
              </Button>
            </div>
          </form>
        </FormProvider>
      )}
    </>
  );
  if (embedded) {
    return (
      <>
        {busy && <Loader />}
        <div className="space-y-6">{form}</div>
      </>
    );
  }
  return (
    <>
      {busy && <Loader />}
      <PageTitle
        title="Staff Member"
        breadcrumbs={[
          { label: "Staff Member", href: "/staff-member/staff-member-list" },
          { label: title, active: true },
        ]}
      />
      <Card>
        <CardBody className="space-y-6">
          <h2 className="text-base font-semibold">{title}</h2>
          {form}
        </CardBody>
      </Card>
    </>
  );
}
