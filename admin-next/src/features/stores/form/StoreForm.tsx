"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { useSessionStore } from "@/core/auth";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { PageTitle } from "@/shared/layout/PageTitle";
import { notify } from "@/shared/notify/notifier";
import { Button } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { Loader } from "@/shared/ui/Loader";
import { Stepper } from "@/shared/ui/Stepper";
import { fetchStore, STORES_KEY } from "../api";
import {
  BANK_FIELDS,
  buildStorePayload,
  DETAILS_FIELDS,
  draftProblems,
  emptyStore,
  INDIA,
  missingDocuments,
  newIncrementId,
  storeSchema,
  valuesFromDetail,
  type StoreFormValues,
} from "./storeForm";
import { saveStore, saveStoreDraft, STORE_FORM_KEY } from "./storeFormApi";
import { StoreBankStep } from "./StoreBankStep";
import { StoreDetailsStep } from "./StoreDetailsStep";
import { StoreStaffStep } from "./StoreStaffStep";

/** The old admin's `btn btn-primary`: every button of the store steps is solid navy (#153450). */
const NAVY = "bg-sidebar text-white hover:bg-sidebar/90";

const STEPS = ["Store Details", "Staff Details", "Bank Details"];

/**
 * Add (no id) or edit (with id) a store in three steps: details, staff, bank.
 * The form starts from the signed-in user's country (phone code, map position), so it waits until that is known:
 * a form made a moment too early would keep India's defaults for a Panama user.
 */
export function StoreForm({ storeId }: { storeId?: number }) {
  const signedIn = useSessionStore((s) => s.user !== null);
  return signedIn ? <StoreFormBody storeId={storeId} /> : <Loader />;
}

function StoreFormBody({ storeId }: { storeId?: number }) {
  const router = useRouter();
  const editing = storeId !== undefined;
  const sessionCountry = useSessionStore((s) => s.user?.country_id) ?? INDIA;
  const [step, setStep] = useState(0);
  /** The draft a new store was saved as, so saving again changes it instead of adding another. */
  const [draftId, setDraftId] = useState<number | null>(null);
  const [incrementId] = useState(newIncrementId);

  const existing = useQuery({
    queryKey: [STORE_FORM_KEY, "one", storeId],
    queryFn: ({ signal }) => fetchStore(storeId!, signal),
    enabled: editing,
  });
  // A store is checked by the rules of its own country, whatever country is selected at the top.
  const countryId = existing.data?.country_id ?? sessionCountry;
  const resolver = useMemo(() => zodResolver(storeSchema(countryId)), [countryId]);
  const methods = useForm<StoreFormValues>({
    resolver,
    // check as the person types, so an error goes away as soon as the field is filled in
    mode: "onChange",
    defaultValues: emptyStore(sessionCountry, incrementId),
  });
  const { reset, trigger, getValues, handleSubmit, setError } = methods;
  useEffect(() => {
    if (existing.data)
      reset(valuesFromDetail(existing.data, existing.data.country_id ?? sessionCountry));
  }, [existing.data, reset, sessionCountry]);

  const save = useApiMutation({
    run: saveStore,
    refresh: [[STORES_KEY]],
    onDone: () => router.push("/store/store-list"),
  });
  const draft = useApiMutation({
    run: saveStoreDraft,
    refresh: [[STORES_KEY]],
    onDone: (response) => {
      if (response.store_id) setDraftId(response.store_id);
    },
  });

  async function goNext() {
    if (step === 0 && !(await trigger([...DETAILS_FIELDS]))) return;
    setStep(step + 1);
  }

  /** Skip leaves a step unchecked, but only once the store has a name. */
  async function skip() {
    if (!getValues("store_name").trim()) {
      setStep(0);
      await trigger("store_name");
      return notify.error("Enter the store name before skipping a step");
    }
    setStep(step + 1);
  }

  /** The step that holds the first field with an error, so the person lands on what to fix. */
  function stepOfFirstError(names: string[]) {
    if (names.some((n) => (DETAILS_FIELDS as readonly string[]).includes(n))) return 0;
    if (names.some((n) => (BANK_FIELDS as readonly string[]).includes(n))) return 2;
    return step;
  }

  const submit = handleSubmit(
    (values) => {
      const missing = missingDocuments(values, countryId);
      if (missing.length > 0) {
        setStep(0);
        return notify.error(`Please upload ${missing[0]}`);
      }
      save.mutate({ id: storeId ?? draftId ?? undefined, payload: buildStorePayload(values) });
    },
    (errors) => {
      setStep(stepOfFirstError(Object.keys(errors)));
      notify.error("Please fill in the required fields");
    },
  );

  /** "Save for later": nothing is required, but what is filled in must be valid. */
  function saveForLater() {
    const problems = draftProblems(getValues(), countryId);
    if (problems.length > 0) {
      problems.forEach((p) => setError(p.field as keyof StoreFormValues, { message: p.message }));
      return notify.error(problems[0].message);
    }
    draft.mutate(buildStorePayload(getValues(), { storeId: storeId ?? draftId ?? undefined }));
  }

  const title = editing ? "Edit Store" : "Add Store";
  const isDraft = !editing || existing.data?.status === 0;
  const busy = save.isPending || draft.isPending || (editing && existing.isPending);
  return (
    <>
      {busy && <Loader />}
      <PageTitle
        title="Store"
        breadcrumbs={[
          { label: "Store", href: "/store/store-list" },
          { label: title, active: true },
        ]}
      />
      <Card>
        <CardBody className="space-y-6">
          <h2 className="text-base font-semibold">{title}</h2>
          <Stepper steps={STEPS} current={step} onStepClick={setStep} />
          {editing && existing.isSuccess && !existing.data ? (
            <p role="alert" className="text-danger">
              This store was not found, or you do not have access to it.
            </p>
          ) : (
            <FormProvider {...methods}>
              <form noValidate onSubmit={(e) => e.preventDefault()}>
                <div hidden={step !== 0}>
                  <StoreDetailsStep countryId={countryId} locate={!editing} />
                </div>
                <div hidden={step !== 1}>
                  <StoreStaffStep />
                </div>
                <div hidden={step !== 2}>
                  <StoreBankStep countryId={countryId} />
                </div>
                <div className="mt-6 flex flex-wrap justify-end gap-3">
                  {step > 0 && (
                    <Button type="button" className={NAVY} onClick={() => setStep(step - 1)}>
                      Previous
                    </Button>
                  )}
                  {/* Details and staff are optional steps: Skip moves on without checking them, once the store has a name
                      (the last step's Submit checks everything and brings you back to what is missing). */}
                  {step < STEPS.length - 1 && (
                    <Button type="button" className={NAVY} onClick={skip}>
                      Skip
                    </Button>
                  )}
                  {isDraft ? (
                    <Button type="button" className={NAVY} onClick={saveForLater} disabled={busy}>
                      Save for later
                    </Button>
                  ) : (
                    // a store that is already live cannot go back to being a draft, so it is saved as it is
                    <Button type="button" className={NAVY} onClick={submit} disabled={busy}>
                      Save Changes
                    </Button>
                  )}
                  {step < STEPS.length - 1 ? (
                    <Button type="button" className={NAVY} onClick={goNext}>
                      Next
                    </Button>
                  ) : (
                    <Button type="button" className={NAVY} onClick={submit} disabled={busy}>
                      Submit
                    </Button>
                  )}
                </div>
              </form>
            </FormProvider>
          )}
        </CardBody>
      </Card>
    </>
  );
}
