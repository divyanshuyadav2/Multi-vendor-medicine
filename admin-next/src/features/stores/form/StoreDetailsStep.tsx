"use client";

import { useRef } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { INDIA_COUNTRY_ID } from "@/core/config/country";
import { PhoneInput } from "@/shared/forms/PhoneInput";
import { Field } from "@/shared/forms/Field";
import { MapPinPicker, type PickedPlace } from "@/shared/maps/MapPinPicker";
import { matchName } from "@/shared/maps/parsePlace";
import { useStates, type RefOption } from "@/shared/reference/useReference";
import { Input } from "@/shared/ui/Input";
import { NativeSelect } from "@/shared/ui/NativeSelect";
import { ImageGuidelines } from "@/shared/upload/ImageGuidelines";
import { ImageUploader } from "@/shared/upload/ImageUploader";
import { uploadImage, type StoredImage } from "@/shared/upload/uploadApi";
import { OpenHoursEditor } from "./OpenHoursEditor";
import { PHONE_LIMITS, type StoreFormValues } from "./storeForm";
import { IdentityDocumentField } from "./StoreDocumentsField";

function Section({ title, children }: { title: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}

const MAP_CENTER = { lat: 28.6139, lng: 77.209 }; // New Delhi

/**
 * The store's pin: search an address, click the map or drag the pin, and the address, position and (when the
 * list knows the place) state and city fill themselves in. The search box IS "Address Line 1" (as in the old form).
 */
function PinLocation({
  states,
  locate,
}: {
  states: RefOption[] | undefined;
  /** Start at the person's current position (a new store). */
  locate: boolean;
}) {
  const {
    control,
    setValue,
    clearErrors,
    formState: { errors },
  } = useFormContext<StoreFormValues>();
  const [latitude, longitude] = useWatch({ control, name: ["latitude", "longitude"] });
  const target = "address_1";
  // Filling from the map is not the person's doing, so a field it leaves empty must not turn red. A value that is set
  // is checked (which also clears an old error); an empty one just has its error cleared.
  const set = (name: keyof StoreFormValues, value: string) => {
    setValue(name, value as never, { shouldValidate: value !== "", shouldDirty: true });
    if (value === "") clearErrors(name);
  };

  function apply(place: PickedPlace) {
    set(target, place.address);
    set("latitude", String(place.latitude));
    set("longitude", String(place.longitude));
    const { parts } = place;
    // These come from the pin, so a new pin replaces them (an old state or city would no longer fit the place), and one
    // the map cannot name is left empty to be chosen. Address Line 2 is also typed by hand: a typed line stays unless
    // the map has an area to put there.
    const state = matchName(states ?? [], parts.province);
    set("state_id", state ? String(state.id) : "");
    set("city", parts.city);
    const area = [parts.neighborhood, parts.postalCode].filter(Boolean).join(" - ");
    if (area) set("address_2", area);
  }

  return (
    <div className="space-y-4">
      <Field
        label="Address Line 1"
        required
        error={errors[target]?.message}
        hint="Search for the address, click the map, or drag the pin. The location fields fill in from it."
      >
        <Controller
          control={control}
          name={target}
          render={({ field }) => (
            <MapPinPicker
              value={field.value}
              onValueChange={field.onChange}
              latitude={latitude}
              longitude={longitude}
              center={MAP_CENTER}
              onPick={apply}
              useCurrentLocation={locate}
              invalid={Boolean(errors[target])}
            />
          )}
        />
      </Field>
    </div>
  );
}

/** Where the store is: the country (India), a state, the pinned address and a typed city. */
function AddressFields({ locate }: { locate: boolean }) {
  const {
    register,
    formState: { errors },
  } = useFormContext<StoreFormValues>();
  const states = useStates(INDIA_COUNTRY_ID).data;

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field label="Country">
        <NativeSelect wrapperClassName="block" disabled value="1" onChange={() => undefined}>
          <option value="1">India</option>
        </NativeSelect>
      </Field>
      <Field label="State" required error={errors.state_id?.message}>
        <NativeSelect wrapperClassName="block" {...register("state_id")}>
          <option value="">Select State</option>
          {(states ?? []).map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </NativeSelect>
      </Field>
      <div className="sm:col-span-2">
        <PinLocation states={states} locate={locate} />
      </div>
      <Field label="Address Line 2" required error={errors.address_2?.message}>
        <Input placeholder="Address Line 2" {...register("address_2")} />
      </Field>
      <Field label="City" required error={errors.city?.message}>
        <Input placeholder="City" {...register("city")} />
      </Field>
    </div>
  );
}

/** Step 1: the store's details, address, opening hours, papers and pictures. */
export function StoreDetailsStep({ locate }: { locate: boolean }) {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<StoreFormValues>();
  const known = useRef(new Map<string, StoredImage>());
  const incrementId = useWatch({ control, name: "increment_id" });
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
            maxLength={PHONE_LIMITS.max}
            {...register("mobile")}
          />
        )}
      />
    </Field>
  );
  const hourErrors = (
    errors.open_hours as ({ to?: { message?: string } } | undefined)[] | undefined
  )?.map((e) => e?.to?.message);

  return (
    <div className="space-y-8">
      <Section title="Store Details">
        {/* in the old form's order: two columns, filled top to bottom */}
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-5">
            <Field label="Store Name" required error={errors.store_name?.message}>
              <Input placeholder="Store Name" {...register("store_name")} />
            </Field>
            <Controller
              control={control}
              name="documents"
              render={({ field: docs }) => (
                <Controller
                  control={control}
                  name="identity_type"
                  render={({ field: type }) => (
                    <IdentityDocumentField
                      incrementId={incrementId}
                      type={type.value}
                      onTypeChange={type.onChange}
                      files={docs.value.identity}
                      onFilesChange={(files) => docs.onChange({ ...docs.value, identity: files })}
                      typeError={errors.identity_type?.message}
                    />
                  )}
                />
              )}
            />
            <Field label="Website URL" required error={errors.website?.message}>
              <Input placeholder="Website URL" {...register("website")} />
            </Field>
          </div>
          <div className="space-y-5">
            <Field label="GSTIN" required error={errors.ruc?.message}>
              <Input placeholder="GSTIN" {...register("ruc")} />
            </Field>
            <Field label="Store Registration Id" required error={errors.store_reg_id?.message}>
              <Input placeholder="Store Registration Id" {...register("store_reg_id")} />
            </Field>
            <Field label="Email" required error={errors.email?.message}>
              <Input type="email" placeholder="Email" {...register("email")} />
            </Field>
            {phone}
          </div>
        </div>
      </Section>

      <Section title="Store Location">
        <AddressFields locate={locate} />
      </Section>

      <Section title="Opening Hours">
        <Controller
          control={control}
          name="open_hours"
          render={({ field }) => (
            <OpenHoursEditor value={field.value} onChange={field.onChange} errors={hourErrors} />
          )}
        />
      </Section>

      <Section title="Share up to 5 Store Images">
        <p className="text-sm font-medium text-heading">Store Images</p>
        <ImageGuidelines noun="Store" max={5} />
        <Controller
          control={control}
          name="images"
          render={({ field }) => {
            // pictures the uploader knows by address, so a reorder or removal maps back to name and folder
            field.value.forEach((image) => known.current.set(image.url, image));
            return (
              <ImageUploader
                value={field.value.map((i) => i.url)}
                maxFiles={5}
                upload={async (file) => {
                  const image = await uploadImage(file);
                  known.current.set(image.url, image);
                  return image.url;
                }}
                onChange={(urls) =>
                  field.onChange(
                    urls.flatMap((url) => {
                      const image = known.current.get(url);
                      return image ? [image] : [];
                    }),
                  )
                }
              />
            );
          }}
        />
      </Section>
    </div>
  );
}
