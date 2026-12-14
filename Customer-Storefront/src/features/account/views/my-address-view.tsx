'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { AddressFormDialog } from '@/features/address/components/address-form-dialog';
import { useAddresses, useMakeDefaultAddress, useRemoveAddress } from '@/features/address/hooks';
import type { Address } from '@/features/address/types';
import { isDefaultAddress, neighbourhoodOf, stateNameOf } from '@/features/address/utils';
import { useT } from '@/i18n/i18n-provider';
import { errorMessage } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { notify } from '@/lib/notify';
import { useHydrated } from '@/lib/use-hydrated';

function AddressCard({
  address,
  index,
  onEdit,
  onRemove,
  onMakeDefault,
  busy,
}: {
  address: Address;
  index: number;
  onEdit: () => void;
  onRemove: () => void;
  onMakeDefault: () => void;
  busy: boolean;
}) {
  const t = useT();
  const isDefault = isDefaultAddress(address);
  const lines = [
    address.address,
    address.address_1,
    address.landmark,
    address.city,
    stateNameOf(address),
    address.township,
    neighbourhoodOf(address),
    address.country_name,
  ];
  const link = cn(
    'cursor-pointer border-r border-current px-2.5 text-xs leading-[13px] last:border-r-0 last:pr-0 hover:underline disabled:opacity-60',
    isDefault ? 'text-white' : 'text-[#346186]',
  );

  return (
    <article className="h-full">
      <header className={cn('flex items-center justify-between gap-2 rounded-t px-[15px] py-2.5 leading-7', isDefault ? 'bg-brand-orange' : 'bg-[#f9f4ef]')}>
        <h2 className={cn('text-sm leading-7 font-semibold', isDefault ? 'text-white' : 'text-black')}>
          {isDefault ? t('Default Address') : `${t('Address')} ${index + 1}`}
        </h2>
        <div className="flex flex-wrap justify-end">
          <button type="button" onClick={onEdit} className={link}>
            {t('Edit')}
          </button>
          <button type="button" disabled={busy} onClick={onRemove} className={link}>
            {t('Remove')}
          </button>
          {!isDefault && (
            <button type="button" disabled={busy} onClick={onMakeDefault} className={link}>
              {t('Set as Default')}
            </button>
          )}
        </div>
      </header>
      <div className={cn('rounded-b border border-t-0 p-[15px] text-[13px]', isDefault ? 'border-brand-orange' : 'border-[#e2e2e2]')}>
        <p className="font-bold">{address.full_name}</p>
        {lines.filter(Boolean).map((line, i) => (
          <p key={i} className="mb-3 leading-[22px] break-words text-[#525252]">
            {line}
          </p>
        ))}
        <p className="leading-[22px] text-[#525252]">
          {t('Phone Number')} : {address.calling_code} {address.mobile}
        </p>
      </div>
    </article>
  );
}

/**
 * /myaccount/my-address (Angular: MyAddressComponent). Adding and editing
 * open the same address dialog as checkout; /add-address and
 * /edit-address/:id open it straight away.
 */
export function MyAddressView({ editing: initialEditing = null }: { editing?: number | 'new' | null }) {
  const t = useT();
  const router = useRouter();
  const { data: addresses, isPending: loading } = useAddresses();
  const hydrated = useHydrated();
  const isPending = loading || !hydrated;
  const remove = useRemoveAddress();
  const makeDefault = useMakeDefaultAddress();
  const [editing, setEditing] = useState<number | 'new' | null>(initialEditing);
  const list = addresses ?? [];
  const editedAddress = typeof editing === 'number' ? list.find((address) => address.id === editing) : undefined;
  // Wait for the list before opening an edit form, and skip unknown ids.
  const dialogOpen = editing === 'new' || Boolean(editedAddress);

  const closeDialog = () => {
    setEditing(null);
    if (initialEditing !== null) router.replace(ROUTES.myAddress);
  };

  const onRemove = async (address: Address) => {
    const confirmed = await notify.confirm(t('Are you sure?'), t('Are you sure you want to remove this address?'), t('Yes'), t('Cancel'));
    if (!confirmed) return;
    remove.mutate(address.id, {
      onSuccess: (response) => void notify.toast(response.message || t('Address removed successfully')),
      onError: (error) => void notify.toast(errorMessage(error), 'error'),
    });
  };

  const onMakeDefault = (address: Address) =>
    makeDefault.mutate(address.id, {
      onSuccess: (response) => void notify.toast(response.message || t('address updated successfully')),
      onError: (error) => void notify.toast(errorMessage(error), 'error'),
    });

  // Angular listed the default address first.
  const sorted = [...list].sort((a, b) => Number(isDefaultAddress(b)) - Number(isDefaultAddress(a)));

  return (
    <>
      {/* Bootstrap row of col-lg-6; the "Add Address" tile is the bordered column itself. */}
      <ul className="-mx-[15px] flex flex-wrap">
        <li className="mb-[25px] w-full lg:w-1/2">
          <button
            type="button"
            onClick={() => setEditing('new')}
            className="flex size-full min-h-[175px] cursor-pointer flex-col items-center justify-center rounded border border-[#e2e2e2] hover:bg-neutral-50"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- 50px static icon */}
            <img src="/images/account/add-plus.png" alt="" width={50} height={50} aria-hidden />
            <span className="mt-1.5 text-[15px] font-semibold text-[#7c7c7c]">{t('Add Address')}</span>
          </button>
        </li>
        {isPending
          ? [0, 1].map((i) => (
              <li key={i} aria-hidden className="mb-[25px] w-full px-[15px] lg:w-1/2">
                <div className="h-[260px] animate-pulse rounded border border-[#e2e2e2] bg-neutral-50" />
              </li>
            ))
          : sorted.map((address, index) => (
              <li key={address.id} className="mb-[25px] w-full px-[15px] lg:w-1/2">
                <AddressCard
                  address={address}
                  index={index}
                  busy={remove.isPending || makeDefault.isPending}
                  onEdit={() => setEditing(address.id)}
                  onRemove={() => void onRemove(address)}
                  onMakeDefault={() => onMakeDefault(address)}
                />
              </li>
            ))}
      </ul>
      {dialogOpen && <AddressFormDialog open onClose={closeDialog} address={editedAddress ?? null} onSaved={() => undefined} />}
    </>
  );
}
