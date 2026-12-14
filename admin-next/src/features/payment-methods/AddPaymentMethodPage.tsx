"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CardElement, Elements, useElements, useStripe } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { INDIA_CALLING_CODE } from "@/core/config/country";
import { COUNTRIES } from "@/shared/data/countries";
import { Field } from "@/shared/forms/Field";
import { PhoneInput } from "@/shared/forms/PhoneInput";
import { PageTitle } from "@/shared/layout/PageTitle";
import { notify } from "@/shared/notify/notifier";
import { Button } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { Combobox } from "@/shared/ui/Combobox";
import { Input } from "@/shared/ui/Input";
import { Loader } from "@/shared/ui/Loader";
import { CARDS_KEY, fetchSetup } from "./api";
import { billingSchema, toBillingDetails, type BillingValues } from "./billingForm";

/** The page: Add Payment Method (after saving, back to the list of cards). */
export function AddPaymentMethodPage() {
  const router = useRouter();
  return (
    <>
      <PageTitle
        title="Add Payment Method"
        breadcrumbs={[{ label: "Payment Methods" }, { label: "Add Payment Method", active: true }]}
      />
      <AddCardPanel onSaved={() => router.push("/payment-methods/savecards")} />
    </>
  );
}

/**
 * Save a card with Stripe: the card number never reaches our server, only Stripe's own fields take it. It is used by
 * the page above and, with `bare`, inside the plan payment panel; `onSaved` gets the id of the card just saved.
 */
export function AddCardPanel({
  onSaved,
  bare = false,
}: {
  onSaved: (paymentMethodId: string | null) => void;
  bare?: boolean;
}) {
  const setup = useQuery({
    queryKey: ["payment-methods", "setup"],
    queryFn: ({ signal }) => fetchSetup(signal),
    staleTime: 0,
    gcTime: 0, // the secret works once
  });
  // One Stripe object for the key the backend sent.
  const stripe = useMemo(
    () => (setup.data ? loadStripe(setup.data.publishableKey) : null),
    [setup.data],
  );
  if (setup.isPending) return <Loader />;
  if (setup.isError) {
    return (
      <p role="alert" className="text-danger">
        {setup.error.message}
      </p>
    );
  }
  return (
    <Elements stripe={stripe}>
      <CardForm clientSecret={setup.data.clientSecret} onSaved={onSaved} bare={bare} />
    </Elements>
  );
}

function CardForm({
  clientSecret,
  onSaved,
  bare,
}: {
  clientSecret: string;
  onSaved: (paymentMethodId: string | null) => void;
  bare: boolean;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const queryClient = useQueryClient();
  const [cardError, setCardError] = useState("");
  const [cardComplete, setCardComplete] = useState(false);
  const [saving, setSaving] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<BillingValues>({
    resolver: zodResolver(billingSchema),
    mode: "onChange",
    defaultValues: {
      name: "",
      line1: "",
      line2: "",
      city: "",
      state: "",
      country: "IN",
      postal_code: "",
      calling_code: INDIA_CALLING_CODE,
      phone: "",
    },
  });

  const submit = handleSubmit(async (values) => {
    const card = elements?.getElement(CardElement);
    if (!stripe || !card) return;
    if (!cardComplete) return setCardError("Please complete the card details.");
    setSaving(true);
    const { error, setupIntent } = await stripe.confirmCardSetup(clientSecret, {
      payment_method: { card, billing_details: toBillingDetails(values) },
    });
    setSaving(false);
    if (error) return notify.toast.error(error.message ?? "The card could not be saved.");
    notify.toast.success("Card has been saved successfully");
    await queryClient.invalidateQueries({ queryKey: [CARDS_KEY] });
    const saved = setupIntent?.payment_method;
    onSaved(typeof saved === "string" ? saved : (saved?.id ?? null));
  });

  const form = (
    <>
      {saving && <Loader />}
      <form noValidate onSubmit={(e) => e.preventDefault()} className="max-w-3xl space-y-6">
        <h2 className="text-base font-semibold">Credit or Debit Cards</h2>
        <Field label="Credit/Debit Card" required error={cardError}>
          <div className="rounded-md border border-input bg-surface p-3">
            <CardElement
              options={{ hidePostalCode: true, style: { base: { fontSize: "16px" } } }}
              onChange={(e) => {
                setCardComplete(e.complete);
                setCardError(e.error?.message ?? "");
              }}
            />
          </div>
        </Field>
        <Field label="Cardholder Name" required error={errors.name?.message}>
          <Input placeholder="Cardholder Name" {...register("name")} />
        </Field>

        <h2 className="text-base font-semibold">Billing Address</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            label="Street Address, P.O. Box, Company Name"
            required
            error={errors.line1?.message}
          >
            <Input {...register("line1")} />
          </Field>
          <Field label="Apartment, Suite, Unit, Building, Floor etc." error={errors.line2?.message}>
            <Input {...register("line2")} />
          </Field>
          <Field label="City" required error={errors.city?.message}>
            <Input {...register("city")} />
          </Field>
          <Field label="State / Province / Region" required error={errors.state?.message}>
            <Input {...register("state")} />
          </Field>
          <Field label="Country" required error={errors.country?.message}>
            <Controller
              control={control}
              name="country"
              render={({ field }) => (
                <Combobox
                  aria-label="Country"
                  placeholder="Select country"
                  options={COUNTRIES.map((c) => ({ value: c.code, label: c.name }))}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </Field>
          <Field label="Postcode, PIN or ZIP Code" required error={errors.postal_code?.message}>
            <Input {...register("postal_code")} />
          </Field>
          <Field label="Phone Number" required error={errors.phone?.message}>
            <Controller
              control={control}
              name="calling_code"
              render={({ field }) => (
                <PhoneInput
                  dialCode={field.value}
                  onDialCodeChange={field.onChange}
                  maxLength={15}
                  placeholder="Phone Number"
                  {...register("phone")}
                />
              )}
            />
          </Field>
        </div>
        <Button variant="navy" disabled={saving || !stripe} onClick={submit}>
          Add Card
        </Button>
      </form>
    </>
  );
  return bare ? (
    form
  ) : (
    <Card>
      <CardBody>{form}</CardBody>
    </Card>
  );
}
