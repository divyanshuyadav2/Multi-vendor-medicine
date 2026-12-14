'use client';

import { useState, type HTMLAttributes, type ReactNode, type SyntheticEvent } from 'react';
import { Controller, useForm, useWatch, type FieldPath } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { APIProvider } from '@vis.gl/react-google-maps';
import { useQueryClient } from '@tanstack/react-query';
import { MapPin } from 'lucide-react';
import { PhoneInput } from '@/components/form/phone-input';
import { Spinner } from '@/components/ui/spinner';
import { env } from '@/config/env';
import { useI18n } from '@/i18n/i18n-provider';
import { errorMessage } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { notify } from '@/lib/notify';
import { statesQuery, useCountries, useSaveAddress, useStates } from '../hooks';
import { fillToValues, placeToForm } from '../place-fill';
import { addressFormDefaults, addressFormSchema, toAddressPayload, type AddressFormValues } from '../schema';
import type { Address } from '../types';
import { PANAMA_ID, phoneRule, withCurrent } from '../utils';
import { OutlineField, OutlineSelect } from './outline-field';
import { PinLocationDrawer } from './pin-location-drawer';
import { StreetAutocomplete } from './street-autocomplete';

export interface AddressFormProps {
  address: Address | null;
  onClose: () => void;
  onSaved: (addressId: number) => void;
}

/** Body of AddressFormDialog, loaded when the dialog opens (keeps the Maps SDK out of the page bundle). */
export default function AddressForm(props: AddressFormProps) {
  const { language } = useI18n();
  if (!env.googleMapsApiKey) return <AddressFormBody {...props} mapsEnabled={false} />;
  return (
    <APIProvider apiKey={env.googleMapsApiKey} language={language}>
      <AddressFormBody {...props} mapsEnabled />
    </APIProvider>
  );
}

/**
 * React bubbles a nested <dialog>'s close event up the component tree, so closing
 * the map panel would also close the address dialog. (`onClose` isn't typed for div.)
 */
const stopCloseBubbling = {
  onClose: (event: SyntheticEvent) => event.stopPropagation(),
} as HTMLAttributes<HTMLDivElement>;

function AddressFormBody({ address, onClose, onSaved, mapsEnabled }: AddressFormProps & { mapsEnabled: boolean }) {
  const { t, language } = useI18n();
  const queryClient = useQueryClient();
  const save = useSaveAddress();
  const [pinOpen, setPinOpen] = useState(false);
  /** The last place pinned on the map, so it reopens there (addresses don't store coordinates). */
  const [lastPin, setLastPin] = useState<google.maps.LatLngLiteral | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    trigger,
    formState: { errors, isSubmitted, touchedFields },
  } = useForm<AddressFormValues>({
    resolver: zodResolver(addressFormSchema),
    mode: 'onTouched',
    defaultValues: addressFormDefaults(address),
  });
  const values = useWatch({ control }) as AddressFormValues;

  const { data: countries = [] } = useCountries();
  const { data: states = [] } = useStates(values.country_id);
  const districts = states.find((s) => String(s.id) === values.state_id)?.districts ?? [];
  const townships = districts.find((d) => d.name === values.city)?.townships ?? [];
  const panama = values.country_id === PANAMA_ID;
  const phone = phoneRule(values.calling_code);

  const err = (name: FieldPath<AddressFormValues>) => {
    const message = name.split('.').reduce<unknown>((node, key) => (node as Record<string, unknown>)?.[key], errors) as { message?: string } | undefined;
    return message?.message ? t(message.message) : undefined;
  };

  const set = (name: FieldPath<AddressFormValues>, value: string) => setValue(name, value, { shouldDirty: true, shouldValidate: isSubmitted });

  const changeCountry = (countryId: string) => {
    set('country_id', countryId);
    for (const name of ['state_id', 'city', 'township', 'neighbourhood'] as const) set(name, '');
  };

  /** Fills the form from a Google result, like Angular's place_changed / pin popup handlers. */
  const applyPlace = async (result: google.maps.GeocoderResult, fallbackName: string, replaceAll = false) => {
    const detected = placeToForm(result.address_components, fallbackName, []).country_id;
    const countryId = detected ?? getValues('country_id');
    const countryStates = countryId ? await queryClient.fetchQuery(statesQuery(countryId, language)).catch(() => []) : [];
    const fill = placeToForm(result.address_components, fallbackName, countryStates);
    const next = fillToValues(fill, getValues(), replaceAll);
    for (const [name, value] of Object.entries(next)) set(name as FieldPath<AddressFormValues>, value as string);
  };

  const onSubmit = handleSubmit((form) =>
    save.mutate(
      { id: address?.id ?? null, body: toAddressPayload(form) },
      {
        onSuccess: ({ id, message }) => {
          onClose();
          onSaved(id || address?.id || 0);
          // After the dialog has closed, so the toast isn't mounted inside it.
          window.setTimeout(() => void notify.toast(message || t('Address saved successfully')), 300);
        },
        onError: (error) => void notify.toast(errorMessage(error), 'error'),
      },
    ),
  );

  const editing = Boolean(address);
  const block = 'p-4 text-[#282c3f] max-[480px]:bg-white';
  const half = 'w-[47.5%]';

  return (
    <div className="flex h-full flex-col">
      <h2 className="shrink-0 border-b border-[#d5d6d9] bg-white py-5 pr-2.5 pl-[30px] text-sm leading-5 font-semibold text-[#535766] max-[480px]:pl-5">
        {editing ? t('EDIT ADDRESS') : t('ADD NEW ADDRESS')}
      </h2>

      <form id="address-form" onSubmit={onSubmit} noValidate className="min-h-0 flex-1 overflow-y-auto text-sm leading-5 max-[480px]:bg-[#f2f2f3]">
        <SectionTitle>{t('CONTACT DETAILS')}</SectionTitle>
        <div className={block}>
          <OutlineField label={`${t('Full Name')}*`} filled={Boolean(values.full_name)} error={err('full_name')} className="mb-4">
            <input type="text" autoComplete="name" {...register('full_name')} />
          </OutlineField>
          <Controller
            control={control}
            name="mobile"
            render={({ field }) => (
              <OutlineField
                label={`${t('Phone No')}*`}
                filled={Boolean(field.value)}
                error={err('mobile')}
                className="pl-[5px]"
                labelClassName="left-[117px] max-w-[calc(100%-124px)]"
              >
                <PhoneInput
                  name={field.name}
                  ref={field.ref}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  dialCode={values.calling_code}
                  onDialCodeChange={(code) => {
                    setValue('calling_code', code);
                    if (touchedFields.mobile || isSubmitted) void trigger('mobile');
                  }}
                  maxLength={phone.max}
                />
              </OutlineField>
            )}
          />
        </div>

        <SectionTitle>{t('ADDRESS')}</SectionTitle>
        <div className={block}>
          <Controller
            control={control}
            name="address"
            render={({ field }) => (
              <div className="relative mb-4">
                <OutlineField label={`${t('Street Address, P.O. Box, Company Name')}*`} filled={Boolean(field.value)} error={err('address')}>
                  <StreetAutocomplete
                    name={field.name}
                    ref={field.ref}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    onPlace={(result, mainText) => void applyPlace(result, mainText)}
                    className={mapsEnabled ? 'pr-11' : undefined}
                  />
                </OutlineField>
                {/* Map pin at the end of the street field (centred on the 51px input, which starts 4px down). */}
                {mapsEnabled && (
                  <button
                    type="button"
                    onClick={() => setPinOpen(true)}
                    aria-label={t('Pin your location using the map')}
                    className="group/pin absolute top-[29.5px] right-2 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-[#f07906] hover:bg-[#fff4eb] hover:text-[#447095]"
                  >
                    <MapPin className="size-[22px]" strokeWidth={1.75} aria-hidden />
                    <span className="pointer-events-none absolute right-0 bottom-[calc(100%+12px)] z-10 hidden w-[200px] rounded border border-[#eee] bg-white p-2.5 text-left text-sm leading-5 text-[#282c3f] group-hover/pin:block after:absolute after:right-[9px] after:-bottom-[9px] after:size-[17px] after:rotate-45 after:border-r after:border-b after:border-[#dbdbdb] after:bg-white">
                      {t('Pin your location using the map')}
                    </span>
                  </button>
                )}
              </div>
            )}
          />
          <OutlineField
            label={`${t('Apartment, Suite, Unit, Building, Floor etc')}.`}
            filled={Boolean(values.address_1)}
            error={err('address_1')}
            className="mb-4"
          >
            <input type="text" {...register('address_1')} />
          </OutlineField>

          <div className="mb-4">
            <p className="mb-2.5 text-[13px] leading-5">
              {t('Please help us with additional instructions to find this address?')} <span className="text-[#f07906]">({t('optional')})</span>
            </p>
            <OutlineField label={t('Landmark')} filled={Boolean(values.landmark)} multiline>
              <textarea
                {...register('landmark')}
                placeholder={t('Provide details such as building description, a nearby landmark or other navigation instructions')}
                className="h-[90px] resize-y pt-[22px] pb-2 leading-[15.75px] placeholder:text-transparent focus:placeholder:text-black/42"
              />
            </OutlineField>
          </div>

          <Controller
            control={control}
            name="country_id"
            render={({ field }) => (
              <OutlineSelect
                label={`${t('Country')}*`}
                error={err('country_id')}
                className="mb-4"
                name={field.name}
                ref={field.ref}
                value={field.value}
                onBlur={field.onBlur}
                onChange={(event) => changeCountry(event.target.value)}
              >
                <option value="">{t('Select Country')}</option>
                {countries.map((country) => (
                  <option key={country.id} value={String(country.id)}>
                    {country.name}
                  </option>
                ))}
              </OutlineSelect>
            )}
          />

          <div className="mb-4 flex items-start justify-between">
            <Controller
              control={control}
              name="state_id"
              render={({ field }) => (
                <OutlineSelect
                  label={`${t('State / Province')}*`}
                  error={err('state_id')}
                  className={half}
                  name={field.name}
                  ref={field.ref}
                  value={field.value}
                  onBlur={field.onBlur}
                  onChange={(event) => {
                    set('state_id', event.target.value);
                    if (panama) for (const name of ['city', 'township'] as const) set(name, '');
                  }}
                >
                  <option value="" disabled>
                    {t('Select State / Province')}
                  </option>
                  {states.map((state) => (
                    <option key={state.id} value={String(state.id)}>
                      {state.state_name}
                    </option>
                  ))}
                </OutlineSelect>
              )}
            />
            {panama ? (
              <Controller
                control={control}
                name="city"
                render={({ field }) => (
                  <OutlineSelect
                    label={`${t('District')}*`}
                    error={err('city')}
                    className={half}
                    name={field.name}
                    ref={field.ref}
                    value={field.value}
                    onBlur={field.onBlur}
                    onChange={(event) => {
                      set('city', event.target.value);
                      set('township', '');
                    }}
                  >
                    <option value="" disabled>
                      {t('Select District')}
                    </option>
                    {withCurrent(
                      districts.map((d) => d.name),
                      field.value,
                    ).map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </OutlineSelect>
                )}
              />
            ) : (
              // Angular showed the City input for India and before a country is chosen.
              <OutlineField label={`${t('City')}*`} filled={Boolean(values.city)} error={err('city')} className={half}>
                <input type="text" autoComplete="address-level2" {...register('city')} />
              </OutlineField>
            )}
          </div>

          {panama && (
            <div className="mb-4 flex items-start justify-between">
              <Controller
                control={control}
                name="township"
                render={({ field }) => (
                  <OutlineSelect
                    label={`${t('Township')}*`}
                    error={err('township')}
                    className={half}
                    name={field.name}
                    ref={field.ref}
                    value={field.value}
                    onBlur={field.onBlur}
                    onChange={field.onChange}
                  >
                    <option value="" disabled>
                      {t('Select Township')}
                    </option>
                    {withCurrent(
                      townships.map((township) => township.name),
                      field.value,
                    ).map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </OutlineSelect>
                )}
              />
              <OutlineField label={`${t('Neighbourhood')}*`} filled={Boolean(values.neighbourhood)} error={err('neighbourhood')} className={half}>
                <input type="text" {...register('neighbourhood')} />
              </OutlineField>
            </div>
          )}

          <div className="flex">
            <OutlineField label={`${t('Zip code')}*`} filled={Boolean(values.zip_code)} error={err('zip_code')} className={half}>
              <input type="text" maxLength={10} autoComplete="postal-code" {...register('zip_code')} />
            </OutlineField>
          </div>
        </div>

        <SectionTitle>{t('SCHEDULE AVAILABILITY')}</SectionTitle>
        <div className={cn(block, 'mb-4')}>
          {values.availability.map((day, index) => (
            <div key={day.day} className="mb-4 flex items-center gap-2.5 last:mb-0">
              <label className="relative w-[29px] shrink-0 cursor-pointer">
                <input
                  type="checkbox"
                  aria-label={t(day.day)}
                  {...register(`availability.${index}.status`)}
                  className="peer block size-[18px] cursor-pointer appearance-none rounded-[2px] border-2 border-black/54 checked:border-[#f07906] checked:bg-[#f07906] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#673ab7]"
                />
                <svg
                  viewBox="0 0 24 24"
                  className="pointer-events-none absolute top-0.5 left-0.5 hidden size-3.5 fill-none stroke-white stroke-[3.5] peer-checked:block"
                  aria-hidden
                >
                  <path d="M4 12.5l5 5L20 6.5" />
                </svg>
              </label>
              <OutlineField label={t('Weekday')} filled className="w-[22%]">
                <input type="text" value={t(day.day)} disabled className="text-xs" />
              </OutlineField>
              {day.status ? (
                <>
                  <OutlineField label={t('Time')} filled className="w-[30%]">
                    <input type="time" {...register(`availability.${index}.opening_time`)} className="pr-1" />
                  </OutlineField>
                  <OutlineField label={t('Time')} filled className="w-[30%]">
                    <input type="time" {...register(`availability.${index}.closing_time`)} className="pr-1" />
                  </OutlineField>
                </>
              ) : (
                <span className="ml-[10%]">{t('Not Available')}</span>
              )}
            </div>
          ))}
        </div>
      </form>

      <div className="shrink-0 bg-white p-2 shadow-[0_-1px_4px_0_#0000004d]">
        <button
          type="submit"
          form="address-form"
          disabled={save.isPending}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded bg-[#f07906] p-3.5 text-sm leading-5 font-semibold tracking-[1px] text-white uppercase disabled:cursor-wait"
        >
          {editing ? t('EDIT ADDRESS') : t('ADD ADDRESS')}
          {save.isPending && <Spinner className="size-4" />}
        </button>
      </div>

      {mapsEnabled && (
        <div className="contents" {...stopCloseBubbling}>
          <PinLocationDrawer
            open={pinOpen}
            onClose={() => setPinOpen(false)}
            initialPosition={lastPin}
            // The form fills as soon as a place is picked (fields the place lacks are emptied); Save keeps the last one.
            onPreview={(result) => {
              setLastPin(result.geometry.location.toJSON());
              void applyPlace(result, '', true);
            }}
            onSave={(result) => {
              setLastPin(result.geometry.location.toJSON());
              void applyPlace(result, '', true);
            }}
          />
        </div>
      )}
    </div>
  );
}

function SectionTitle({ className, children }: { className?: string; children: ReactNode }) {
  return <h3 className={cn('px-4 pt-4 text-xs leading-5 font-semibold text-[#282c3f]', className)}>{children}</h3>;
}
