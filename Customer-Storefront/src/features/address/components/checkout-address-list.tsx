'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useT } from '@/i18n/i18n-provider';
import { errorMessage } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { notify } from '@/lib/notify';
import { useMakeDefaultAddress, useRemoveAddress } from '../hooks';
import type { Address } from '../types';
import { isDefaultAddress, neighbourhoodOf, stateNameOf, titleCase } from '../utils';
import { AddressFormDialog } from './address-form-dialog';

export interface CheckoutAddressListProps {
  addresses: Address[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  /** Optional: called after an add/edit/remove/default change, e.g. to refetch the checkout. */
  onChange?: () => void;
}

type DialogState = { open: false } | { open: true; address: Address | null };

/** Delivery address picker on the checkout page (Angular: app-address-list). */
export function CheckoutAddressList({ addresses, selectedId, onSelect, onChange }: CheckoutAddressListProps) {
  const t = useT();
  const remove = useRemoveAddress();
  const makeDefault = useMakeDefaultAddress();
  const [dialog, setDialog] = useState<DialogState>({ open: false });
  /** Address just added here: shown with a "NEW" badge; the shopper chooses whether to use it. */
  const [newId, setNewId] = useState<number | null>(null);
  const addingNew = useRef(false);
  const newCardRef = useRef<HTMLDivElement>(null);
  const newIsListed = newId !== null && addresses.some((address) => address.id === newId);

  // Bring the new address into view once the refreshed list includes it.
  useEffect(() => {
    if (newIsListed) newCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [newIsListed]);

  const newBadge = (id: number) =>
    id === newId ? (
      <span className="ml-2 rounded-full bg-[#e6f4ea] px-2 py-0.5 text-[10px] leading-4 font-bold tracking-[0.5px] text-[#1e7e34] uppercase">{t('New')}</span>
    ) : null;

  const defaults = addresses.filter(isDefaultAddress);
  const others = addresses.filter((address) => !isDefaultAddress(address));
  const selectedExists = addresses.some((address) => address.id === selectedId);
  // Angular: pick the default address when nothing is selected. If the selected one was
  // removed and there's no default, fall back to the first address instead of a stale id.
  const fallbackId = defaults[0]?.id ?? (selectedId !== null ? addresses[0]?.id : undefined) ?? null;

  useEffect(() => {
    if (!selectedExists && fallbackId !== null) onSelect(fallbackId);
  }, [selectedExists, fallbackId, onSelect]);

  const onRemove = async (address: Address) => {
    const confirmed = await notify.confirm(t('Are you sure?'), t('Are you sure you want to remove this address?'), t('Yes'), t('Cancel'));
    if (!confirmed) return;
    remove.mutate(address.id, {
      onSuccess: (res) => {
        onChange?.();
        if (res.message) void notify.toast(res.message);
      },
      onError: (error) => void notify.toast(errorMessage(error), 'error'),
    });
  };

  const onMakeDefault = (address: Address) =>
    makeDefault.mutate(address.id, {
      onSuccess: (res) => {
        // Only the default changes; the delivery choice stays what the shopper picked.
        onChange?.();
        void notify.toast(res.message || t('address updated successfully'));
      },
      onError: (error) => void notify.toast(errorMessage(error), 'error'),
    });

  const busy = remove.isPending || makeDefault.isPending;

  return (
    <div className={cn('text-sm leading-5 text-text', busy && 'pointer-events-none opacity-70')} aria-busy={busy || undefined}>
      <div className="mb-3 h-[45px]">
        <h3 className="py-3 text-lg leading-5 font-semibold text-[#282c3f]">
          {addresses.length === 0 ? t('Add Delivery Address') : t('Select Delivery Address')}
        </h3>
      </div>

      {defaults.length > 0 && (
        <div>
          {defaults.map((address) => {
            const selected = address.id === selectedId;
            return (
              <div key={address.id}>
                <div className="flex flex-wrap items-center justify-between bg-linear-to-t from-[#dd7f32] to-[#ef9e4c] px-[15px] shadow-[0_2px_5px_0_rgba(0,0,0,0.16),0_2px_10px_0_rgba(0,0,0,0.12)]">
                  <div ref={address.id === newId ? newCardRef : undefined} className="py-[15px] text-xs leading-5 font-semibold text-white">
                    {t('DEFAULT ADDRESS')}
                    {newBadge(address.id)}
                  </div>
                  <div className="-mr-[3px] flex items-center">
                    <HeaderButton tone="light" onClick={() => setDialog({ open: true, address })}>
                      {t('Edit')}
                    </HeaderButton>
                    <HeaderButton tone="light" onClick={() => void onRemove(address)}>
                      {t('Remove')}
                    </HeaderButton>
                  </div>
                </div>
                <AddressCard selected={selected} onSelect={() => onSelect(address.id)} className="pt-[19px] pr-4 pb-[15px] pl-12" radioClassName="top-5 left-5">
                  <AddressLines address={address} name={address.full_name ?? ''} variant="default" />
                </AddressCard>
              </div>
            );
          })}
        </div>
      )}

      {/* Every saved address is listed so the shopper can choose (Angular hid the others behind a checkbox). */}
      {others.map((address) => {
        const selected = address.id === selectedId;
        return (
          <AddressCard
            key={address.id}
            selected={selected}
            onSelect={() => onSelect(address.id)}
            className="p-5 pl-[50px]"
            radioClassName="top-[23px] left-5"
            header={
              <div
                ref={address.id === newId ? newCardRef : undefined}
                className={cn(
                  'flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b px-[15px] py-3',
                  selected ? 'border-[#fbd7b3] bg-[#fff4eb]' : 'border-[#eaeaec] bg-[#f5f6f8]',
                )}
              >
                <div className="flex items-center text-xs leading-5 font-bold tracking-[0.5px] text-[#282c3f]">
                  {defaults.length === 0 ? t('ADDRESS LIST') : t('OTHER ADDRESS')}
                  {newBadge(address.id)}
                  {selected && (
                    <span className="ml-2 rounded-full bg-brand-orange px-2 py-0.5 text-[10px] leading-4 font-bold tracking-[0.5px] text-white uppercase">
                      {t('Delivering here')}
                    </span>
                  )}
                </div>
                <div className="flex items-center">
                  <HeaderButton tone="blue" onClick={() => setDialog({ open: true, address })}>
                    {t('Edit')}
                  </HeaderButton>
                  <HeaderButton tone="blue" onClick={() => void onRemove(address)}>
                    {t('Remove')}
                  </HeaderButton>
                  <HeaderButton tone="blue" onClick={() => onMakeDefault(address)}>
                    {t('Set as a default')}
                  </HeaderButton>
                </div>
              </div>
            }
          >
            <AddressLines address={address} name={titleCase(address.full_name ?? '')} variant="other" />
          </AddressCard>
        );
      })}

      <button
        type="button"
        onClick={() => {
          addingNew.current = true;
          setDialog({ open: true, address: null });
        }}
        className="mb-[25px] block h-[72px] w-full cursor-pointer rounded border border-dashed border-[#d4d5d9] pt-[27px] pr-0 pb-[26px] pl-[19px] text-left shadow-[0_0_4px_rgba(40,44,63,0.08)]"
      >
        <span className="block text-base leading-5 font-medium text-[#f07906]">+ {t('ADD NEW ADDRESS')}</span>
      </button>

      <AddressFormDialog
        open={dialog.open}
        address={dialog.open ? dialog.address : null}
        onClose={() => {
          setDialog({ open: false });
          // Saving calls onClose then onSaved in the same tick, so clear the flag afterwards.
          setTimeout(() => (addingNew.current = false));
        }}
        onSaved={(id) => {
          if (addingNew.current) {
            // A new address doesn't replace the current choice; the shopper picks it from the list.
            addingNew.current = false;
            if (id) setNewId(id);
          } else if (id) {
            onSelect(id);
          }
          onChange?.();
        }}
      />
    </div>
  );
}

function AddressCard({
  selected,
  onSelect,
  header,
  className,
  radioClassName,
  children,
}: {
  selected: boolean;
  onSelect: () => void;
  header?: ReactNode;
  className?: string;
  radioClassName: string;
  children: ReactNode;
}) {
  return (
    <div
      role="radio"
      aria-checked={selected}
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect();
        }
      }}
      className={cn(
        'relative mb-2 cursor-pointer rounded border border-[#eaeaec] align-top select-none',
        'hover:border-[#d4d5d9] hover:shadow-[0_0_4px_rgba(40,44,63,0.08)]',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#673ab7]',
        selected && 'border-brand-orange shadow-[0_0_0_1px_#f07906] hover:border-brand-orange hover:shadow-[0_0_0_1px_#f07906]',
      )}
    >
      {header}
      <div className={cn('relative', className)}>
        <RadioIcon selected={selected} className={radioClassName} />
        {children}
      </div>
    </div>
  );
}

function AddressLines({ address, name, variant }: { address: Address; name: string; variant: 'default' | 'other' }) {
  const t = useT();
  return (
    // Flex like Angular's <label>, so the mobile line's margin doesn't collapse.
    <div className={cn('mb-[5px] flex flex-col items-start', variant === 'other' && 'text-[#535766]')}>
      <div className={cn(variant === 'other' && 'text-[15px] font-semibold text-[#282c3f]')}>{name}</div>
      <div className="mt-3 break-all">
        {address.address_1} {address.address}
      </div>
      {variant === 'default' ? (
        // Angular: "city, township neighborhood state - zip"
        <span>
          {address.city},{' '}
          <span>
            {address.township} {neighbourhoodOf(address)}
          </span>{' '}
          {stateNameOf(address)} - {address.zip_code}
        </span>
      ) : (
        <>
          <span>
            {address.city}, {stateNameOf(address)} - {address.zip_code}
          </span>
          <div>{address.country_name}</div>
        </>
      )}
      <div className="mt-3 mb-4">
        <span>{t('Mobile')}: </span>
        <span className={cn('font-medium', variant === 'other' && 'text-[#282c3f]')}>
          {variant === 'other' && address.calling_code ? `${address.calling_code} ` : ''}
          {address.mobile}
        </span>
      </div>
    </div>
  );
}

function RadioIcon({ selected, className }: { selected: boolean; className: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden className={cn('absolute', selected ? 'fill-[#f07906]' : 'fill-current', className)}>
      <path
        fillRule="evenodd"
        d="M8 14.933A6.941 6.941 0 0 1 1.067 8 6.941 6.941 0 0 1 8 1.067 6.941 6.941 0 0 1 14.933 8 6.941 6.941 0 0 1 8 14.933M8 0C3.589 0 0 3.589 0 8s3.589 8 8 8 8-3.589 8-8-3.589-8-8-8"
      />
      {selected && <path d="M8 3.429a4.571 4.571 0 1 0 0 9.143 4.571 4.571 0 0 0 0-9.143" />}
    </svg>
  );
}

/** The uppercase text buttons in the card headers, separated by a 1px rule. */
function HeaderButton({ tone, onClick, children }: { tone: 'light' | 'blue'; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      className={cn(
        'mr-2.5 cursor-pointer border-r pr-[15px] text-sm leading-[14px] font-semibold uppercase last:mr-0 last:border-r-0 last:pr-0',
        tone === 'light' ? 'border-white tracking-[0.5px] text-white' : 'border-[#c9cbd1] text-[13px] text-[#0078ff] hover:underline',
      )}
    >
      {children}
    </button>
  );
}
