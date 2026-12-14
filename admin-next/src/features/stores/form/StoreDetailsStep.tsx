"use client";

import { useRef, useState } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { PhoneInput } from "@/shared/forms/PhoneInput";
import { Field } from "@/shared/forms/Field";
import { MapPinPicker, type PickedPlace } from "@/shared/maps/MapPinPicker";
import { matchName } from "@/shared/maps/parsePlace";
import { useStates } from "@/shared/reference/useReference";
import { Input } from "@/shared/ui/Input";
import { NativeSelect } from "@/shared/ui/NativeSelect";
import { ImageGuidelines } from "@/shared/upload/ImageGuidelines";
import { ImageUploader } from "@/shared/upload/ImageUploader";
import { uploadImage, type StoredImage } from "@/shared/upload/uploadApi";
import { OpenHoursEditor } from "./OpenHoursEditor";
import { districtsOf, panamaPinFields, townshipsOf, withCurrent, type Province } from "./places";
import { PANAMA, phoneLimits, type StoreFormValues } from "./storeForm";
import { IdentityDocumentField, StoreDocumentsField } from "./StoreDocumentsField";

function Section({ title, children }: { title: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}

const MAP_CENTER = { [PANAMA]: { lat: 8.9824, lng: -79.5199 } } as const;
const DEFAULT_CENTER = { lat: 28.6139, lng: 77.209 }; // New Delhi, for India

/**
 * The store's pin: search an address, click the map or drag the pin, and the address, position and (when the
 * lists know the place) province, district and township fill themselves in. If the map cannot load, the position
 * is typed instead.
 */
function PinLocation({
  countryId,
  provinces,
  locate,
}: {
  countryId: number;
  provinces: Province[] | undefined;
  /** Start at the person's current position (a new store). */
  locate: boolean;
}) {
  const {
    register,
    control,
    setValue,
    clearErrors,
    formState: { errors },
  } = useFormContext<StoreFormValues>();
  const [manual, setManual] = useState(false);
  const [latitude, longitude] = useWatch({ control, name: ["latitude", "longitude"] });
  const panama = countryId === PANAMA;
  // Panama keeps the pin's address in its own field; India's search box IS "Address Line 1" (as in the old forms)
  const target = panama ? "address_line_1" : "address_1";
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
    if (panama) {
      // the street follows the pin (also when it is moved), as do the lists the map knows
      Object.entries(panamaPinFields(parts, provinces)).forEach(([name, value]) =>
        set(name as keyof StoreFormValues, value),
      );
      return;
    }
    const province = matchName(provinces ?? [], parts.province);
    if (province) set("state_id", String(province.id));
    if (parts.city || parts.district) set("city", parts.city || parts.district);
  }

  return (
    <div className="space-y-4">
      <Field
        label={panama ? "Store Pin Location" : "Address Line 1"}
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
              center={MAP_CENTER[countryId as keyof typeof MAP_CENTER] ?? DEFAULT_CENTER}
              onPick={apply}
              onUnavailable={() => setManual(true)}
              useCurrentLocation={locate}
              invalid={Boolean(errors[target])}
            />
          )}
        />
      </Field>
      {manual && panama && (
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Map Pin Latitude" required error={errors.latitude?.message}>
            <Input inputMode="decimal" placeholder="e.g. 8.9824" {...register("latitude")} />
          </Field>
          <Field label="Map Pin Longitude" required error={errors.longitude?.message}>
            <Input inputMode="decimal" placeholder="e.g. -79.5199" {...register("longitude")} />
          </Field>
        </div>
      )}
    </div>
  );
}

/** Where the store is. Panama picks province, district and township from lists; India types a city. */
function AddressFields({ countryId, locate }: { countryId: number; locate: boolean }) {
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = useFormContext<StoreFormValues>();
  const provinces = useStates(countryId).data as Province[] | undefined;
  const [stateId, city, township] = useWatch({ control, name: ["state_id", "city", "township"] });

  const pin = <PinLocation countryId={countryId} provinces={provinces} locate={locate} />;
  if (countryId !== PANAMA) {
    // India's form has no map: a country, a state and a typed address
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
            {(provinces ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <div className="sm:col-span-2">{pin}</div>
        <Field label="Address Line 2" required error={errors.address_2?.message}>
          <Input placeholder="Address Line 2" {...register("address_2")} />
        </Field>
        <Field label="City" required error={errors.city?.message}>
          <Input placeholder="City" {...register("city")} />
        </Field>
      </div>
    );
  }

  const districts = withCurrent(
    districtsOf(provinces, stateId).map((d) => d.name),
    city,
  );
  const townships = withCurrent(
    townshipsOf(provinces, stateId, city).map((t) => t.name),
    township,
  );
  return (
    <div className="space-y-5">
      {pin}
      <div className="grid gap-5 sm:grid-cols-2">
        {/* Controlled, so a value set from the map still shows once its options have been drawn */}
        <Field label="Province" required error={errors.state_id?.message}>
          <Controller
            control={control}
            name="state_id"
            render={({ field }) => (
              <NativeSelect
                wrapperClassName="block"
                name={field.name}
                value={field.value}
                onBlur={field.onBlur}
                onChange={(e) => {
                  field.onChange(e.target.value);
                  setValue("city", "");
                  setValue("township", "");
                }}
              >
                <option value="">Select Province</option>
                {(provinces ?? []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </NativeSelect>
            )}
          />
        </Field>
        <Field label="District" required error={errors.city?.message}>
          <Controller
            control={control}
            name="city"
            render={({ field }) => (
              <NativeSelect
                wrapperClassName="block"
                name={field.name}
                value={field.value}
                disabled={!stateId}
                onBlur={field.onBlur}
                onChange={(e) => {
                  field.onChange(e.target.value);
                  setValue("township", "");
                }}
              >
                <option value="">Select District</option>
                {districts.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </NativeSelect>
            )}
          />
        </Field>
        <Field label="Township" required error={errors.township?.message}>
          <Controller
            control={control}
            name="township"
            render={({ field }) => (
              <NativeSelect
                wrapperClassName="block"
                name={field.name}
                value={field.value}
                disabled={!city}
                onBlur={field.onBlur}
                onChange={(e) => field.onChange(e.target.value)}
              >
                <option value="">Select Township</option>
                {townships.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </NativeSelect>
            )}
          />
        </Field>
        <Field label="Neighborhood" required error={errors.neighborhood?.message}>
          <Input placeholder="Neighborhood" {...register("neighborhood")} />
        </Field>
        <Field label="Street or Avenue" required error={errors.address_1?.message}>
          <Input placeholder="Street or Avenue" {...register("address_1")} />
        </Field>
        <Field
          label="Name of Building, Floor, Office No., etc."
          required
          error={errors.address_2?.message}
        >
          <Input
            placeholder="Name of Building, Floor, Office No., etc."
            {...register("address_2")}
          />
        </Field>
      </div>
    </div>
  );
}

/** Step 1: the store's details, address, opening hours, papers and pictures. */
export function StoreDetailsStep({ countryId, locate }: { countryId: number; locate: boolean }) {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<StoreFormValues>();
  const known = useRef(new Map<string, StoredImage>());
  const panama = countryId === PANAMA;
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
            maxLength={phoneLimits(countryId).max}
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
        {panama ? (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Store Name" required error={errors.store_name?.message}>
              <Input placeholder="Store Name" {...register("store_name")} />
            </Field>
            <Field label="RUC" required error={errors.ruc?.message}>
              <Input placeholder="RUC" {...register("ruc")} />
            </Field>
            <Field label="Email" required error={errors.email?.message}>
              <Input type="email" placeholder="Email" {...register("email")} />
            </Field>
            <Field label="Your Business Website" required error={errors.website?.message}>
              <Input placeholder="www.example.com" {...register("website")} />
            </Field>
            {phone}
          </div>
        ) : (
          // India, in the old form's order: two columns, filled top to bottom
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
              <Field label="#RUC" required error={errors.ruc?.message}>
                <Input placeholder="#RUC" {...register("ruc")} />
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
        )}
      </Section>

      <Section title={panama ? "Store Address" : "Store Location"}>
        <AddressFields countryId={countryId} locate={locate} />
      </Section>

      {panama && (
        <Section
          title={
            <>
              Store Documents<span className="text-danger">*</span>{" "}
              <span className="text-sm font-medium">
                (Upload using *.png, *.tiff, *.tif, *.jpg, *.jpeg, and *.pdf files, with max of 10
                MB per file.)
              </span>
            </>
          }
        >
          <Controller
            control={control}
            name="documents"
            render={({ field }) => (
              <StoreDocumentsField
                incrementId={incrementId}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
        </Section>
      )}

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
