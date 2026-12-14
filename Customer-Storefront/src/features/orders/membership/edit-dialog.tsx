'use client';

import { useRef, useState, type HTMLAttributes, type ReactNode, type SyntheticEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AddressFormDialog } from '@/features/address/components/address-form-dialog';
import { useAddresses } from '@/features/address/hooks';
import type { Address } from '@/features/address/types';
import { checkoutApi } from '@/features/checkout/api';
import type { SelfPickupForm } from '@/features/checkout/types';
import { useSavedCards } from '@/features/payment/hooks';
import type { SavedCard } from '@/features/payment/types';
import { offerForProduct, recurringApi } from '@/features/recurring/api';
import { ItemImage } from '@/features/shopping-lists/components/item-image';
import { useI18n } from '@/i18n/i18n-provider';
import { errorMessage } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { notify } from '@/lib/notify';
import { mediumDate, productImage, stateName, titleCase } from '../utils';
import { membershipApi } from './api';
import { CardForm } from './card-form';
import { useRefreshOrders } from './hooks';
import { MemModal } from './modal';
import type { DeliveryMode, MembershipOrder, MembershipUpdate, PlanOption } from './types';
import { DELIVERY_MODES, deliveryModeOf, formatDiscount, money, num, orderSummary, pickupOf, planOf, saveDeliveryOverride } from './utils';

type Tab = 'recurrence' | 'quantity' | 'address' | 'card';
const TABS: { key: Tab; label: string }[] = [
  { key: 'recurrence', label: 'Recurrence' },
  { key: 'quantity', label: 'Quantity' },
  { key: 'address', label: 'Delivery' },
  { key: 'card', label: 'Payment' },
];

const stopCloseBubbling = { onClose: (event: SyntheticEvent) => event.stopPropagation() } as HTMLAttributes<HTMLDivElement>;
const sameId = (a: unknown, b: unknown) => a !== null && a !== undefined && b !== null && b !== undefined && String(a) === String(b);
const EMPTY_PICKUP: SelfPickupForm = {
  receiver: '',
  identification_no: '',
  receiver_email: '',
  calling_code: '+507',
  phone_number: '',
  pickup_date: '',
  pickup_from: '',
  pickup_to: '',
};

/** "Edit Subscription": plan, quantity, delivery and card (Angular: edit modal). */
export function EditDialog({ order, onClose }: { order: MembershipOrder | null; onClose: () => void }) {
  const { t } = useI18n();
  return (
    <MemModal open={order !== null} onClose={onClose} label={t('Edit Subscription')} className="max-w-[min(560px,calc(100vw-32px))]">
      {order && <EditBody key={order.id} initial={order} onClose={onClose} />}
    </MemModal>
  );
}

function EditBody({ initial, onClose }: { initial: MembershipOrder; onClose: () => void }) {
  const { t, language } = useI18n();
  const refresh = useRefreshOrders();
  const addresses = useAddresses();
  const cards = useSavedCards();
  const productId = Number(initial.product_id);

  /** The saved state: after a save the dialog stays open and this becomes the new baseline (Angular commitEditBaseline). */
  const [order, setOrder] = useState(initial);
  const [tab, setTab] = useState<Tab>('address');
  const basePlan = planOf(order);
  const unitPrice = Number.parseFloat(String(order.product?.price || order.price || 0)) || 0;

  const [recurrenceId, setRecurrenceId] = useState<number | string | null>(basePlan.recurrence_id ?? null);
  const [quantity, setQuantity] = useState(Number(order.quantity) || 1);
  const [addressId, setAddressId] = useState<number | null>(order.address && 'id' in order.address ? Number((order.address as Address).id) || null : null);
  const [mode, setMode] = useState<DeliveryMode>(deliveryModeOf(order));
  const orderCardId = order.payment_method_id ?? order.card?.id ?? null;
  const [cardId, setCardId] = useState<string | null>(null);
  const [originalCardId, setOriginalCardId] = useState<string | null>(null);
  const [discountOverride, setDiscountOverride] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  // Pickup details: the subscription's, else the ones saved on the profile (Angular loadSelfPickup).
  const orderPickup = pickupOf(order);
  const [savedPickup, setSavedPickup] = useState<(SelfPickupForm & { address_id?: number }) | null>(
    orderPickup.receiver
      ? { ...EMPTY_PICKUP, ...(orderPickup as Partial<SelfPickupForm>), address_id: Number(orderPickup.address_id ?? orderPickup.id) || undefined }
      : null,
  );
  const [pickupEditingState, setPickupEditing] = useState<boolean | null>(orderPickup.receiver ? false : null);
  const [pickupFormState, setPickupForm] = useState<SelfPickupForm>(EMPTY_PICKUP);
  const [pickupDirty, setPickupDirty] = useState(false);
  const [cardFormMode, setCardFormMode] = useState<'add' | 'edit' | null>(null);
  const [editingCard, setEditingCard] = useState<SavedCard | null>(null);
  const [cardSaving, setCardSaving] = useState(false);
  const submitCard = useRef<(() => Promise<void>) | null>(null);
  const [addressDialog, setAddressDialog] = useState<{ address: Address | null } | null>(null);

  // Plans the product can switch to (Angular loadRecurrenceOptions).
  const offers = useQuery({ queryKey: ['recurring-offer', productId], queryFn: () => recurringApi.byProducts([productId]), enabled: productId > 0 });
  const offer = offers.data ? offerForProduct(offers.data, productId) : undefined;
  const options: PlanOption[] = (offer?.plans ?? []).map((plan) => ({
    recurrence_id: plan.id,
    recurrence_title: plan.title,
    recurrence_days: plan.days,
    first_order_value: offer?.firstOrder.raw?.value ?? offer?.firstOrder.value,
    first_order_type: offer?.firstOrder.raw?.type ?? offer?.firstOrder.type ?? 'percentage',
    recurring_value: offer?.recurring.raw?.value ?? offer?.recurring.value,
    recurring_type: offer?.recurring.raw?.type ?? offer?.recurring.type ?? 'percentage',
  }));
  // Keep the current plan visible even when the promo no longer lists it.
  if (recurrenceId !== null && offers.data && !options.some((option) => sameId(option.recurrence_id, recurrenceId))) {
    options.unshift({
      recurrence_id: recurrenceId,
      recurrence_title: basePlan.recurrence_title || t('Current plan'),
      recurrence_days: basePlan.recurrence_days,
      first_order_value: basePlan.first_order_value,
      first_order_type: basePlan.first_order_type || 'percentage',
      recurring_value: basePlan.recurring_value,
      recurring_type: basePlan.recurring_type || 'percentage',
    });
  }
  const effectiveRecurrenceId = recurrenceId ?? options[0]?.recurrence_id ?? null;
  const selectedPlan = options.find((option) => sameId(option.recurrence_id, effectiveRecurrenceId));
  const activeDiscount =
    discountOverride ?? (Number.parseFloat(String(selectedPlan?.recurring_value ?? offer?.recurring.value ?? basePlan.recurring_value ?? 0)) || 0);

  // The saved card of this subscription, else the first one (Angular openEditModal).
  const cardList = cards.data ?? [];
  const defaultCardId = cardList.find((card) => sameId(card.id, orderCardId))?.id ?? cardList[0]?.id ?? null;
  const effectiveCardId = cardId ?? defaultCardId;
  const effectiveOriginalCard = originalCardId ?? defaultCardId;
  const selectedCard = cardList.find((card) => sameId(card.id, effectiveCardId)) ?? null;

  const addressList = addresses.data ?? [];
  const selectedAddress = mode === 'self_pickup' ? null : (addressList.find((address) => address.id === addressId) ?? null);

  const profilePickup = useQuery({ queryKey: ['self-pickup'], queryFn: checkoutApi.selfPickup, enabled: mode === 'self_pickup' });
  const profile = profilePickup.data?.receiver
    ? { ...EMPTY_PICKUP, ...(profilePickup.data as Partial<SelfPickupForm>), address_id: Number(profilePickup.data.address_id) || undefined }
    : null;
  const pickup = savedPickup ?? profile;
  // Shown as a summary when details exist, as a form otherwise (or while editing).
  const pickupEditing = pickupEditingState ?? !pickup?.receiver;
  const pickupForm = pickupDirty ? pickupFormState : { ...EMPTY_PICKUP, ...pickup };

  const grossTotal = Number((unitPrice * quantity).toFixed(2));
  const totalPrice = Number((grossTotal - (grossTotal * activeDiscount) / 100).toFixed(2));
  const originalTotal = Number((unitPrice * (Number(order.quantity) || 1) * (1 - activeDiscount / 100)).toFixed(2));
  const qtyChanged = quantity !== (Number(order.quantity) || 1);
  const baseAddressId = order.address && 'id' in order.address ? Number((order.address as Address).id) || null : null;
  const hasChanges =
    qtyChanged ||
    (effectiveRecurrenceId !== null && !sameId(effectiveRecurrenceId, basePlan.recurrence_id)) ||
    (addressId !== null && addressId !== baseAddressId) ||
    ((effectiveCardId !== null || effectiveOriginalCard !== null) && !sameId(effectiveCardId, effectiveOriginalCard)) ||
    mode !== deliveryModeOf(order) ||
    (mode === 'self_pickup' && Boolean(pickup?.address_id) && pickup?.address_id !== (Number(orderPickup.address_id ?? orderPickup.id) || 0)) ||
    (mode === 'self_pickup' && (pickupEditing || !pickup?.address_id) && pickupDirty);

  const selectPlan = (option: PlanOption) => {
    setRecurrenceId(option.recurrence_id);
    if (option.recurring_value !== null && option.recurring_value !== undefined) setDiscountOverride(Number.parseFloat(String(option.recurring_value)) || 0);
  };

  const pickupValid =
    Boolean(pickupForm.receiver.trim() && pickupForm.identification_no.trim() && pickupForm.pickup_date && pickupForm.pickup_from && pickupForm.pickup_to) &&
    /^\S+@\S+\.\S+$/.test(pickupForm.receiver_email) &&
    pickupForm.phone_number.length >= 6 &&
    pickupForm.phone_number.length <= 14;

  /** POST update-membership-subscription (Angular postSubscriptionUpdate). */
  const postUpdate = async (pickupData: (SelfPickupForm & { address_id?: number }) | null) => {
    const isPickup = mode === 'self_pickup';
    const body: MembershipUpdate = {
      order_item_id: order.id,
      recurrence_id: effectiveRecurrenceId!,
      quantity,
      delivery_option: mode,
      delivery_type: mode,
      shipping_option: mode,
      is_self_pickup: isPickup ? 1 : 0,
      is_self_pickup_bool: isPickup,
      self_pickup_flag: isPickup ? 1 : 0,
      ...(isPickup && pickupData?.address_id && { address_id: pickupData.address_id }),
      ...(isPickup && pickupData && { self_pickup: pickupData as unknown as Record<string, unknown> }),
      ...(!isPickup && addressId && { address_id: addressId }),
      ...(effectiveCardId && { payment_method_id: effectiveCardId }),
    };
    const response = await membershipApi.update(body);
    // Remember the delivery choice in case the list comes back without it (Angular applyLocalOrderDeliveryUpdate).
    saveDeliveryOverride(order.id, mode, isPickup ? (pickupData as unknown as Record<string, unknown>) : null);
    setOrder({
      ...order,
      quantity,
      is_self_pickup: isPickup ? 1 : 0,
      delivery_option: mode,
      recurring_details: { ...basePlan, recurrence_id: effectiveRecurrenceId, recurring_value: activeDiscount },
      ...(!isPickup && selectedAddress && { address: selectedAddress as MembershipOrder['address'] }),
      ...(isPickup && pickupData && { self_pickup: pickupData }),
      ...(!isPickup && { self_pickup: null, self_pickup_address: null, pickup_details: null, pickup: null }),
      payment_method_id: effectiveCardId,
    });
    setOriginalCardId(effectiveCardId);
    setPickupEditing(false);
    setPickupDirty(false);
    void notify.toast(response.message || t('Subscription updated'));
    void refresh();
  };

  const save = async () => {
    if (saving) return;
    if (cardFormMode) return void submitCard.current?.();
    if (!effectiveRecurrenceId) {
      setTab('recurrence');
      return void notify.toast(t('Please select a recurrence plan'), 'error');
    }
    let pickupData = pickup;
    if (mode === 'self_pickup') {
      if (pickupEditing || !pickup?.address_id) {
        if (!pickupValid) {
          setTab('address');
          setPickupEditing(true);
          return void notify.toast(t('Please fill all self pickup fields'), 'error');
        }
      }
    } else if (!addressId) {
      setTab('address');
      return void notify.toast(t('Please select a delivery address'), 'error');
    }
    setSaving(true);
    try {
      // New or changed pickup details are saved first, then used by the subscription.
      if (mode === 'self_pickup' && (pickupEditing || !pickup?.address_id)) {
        const response = await checkoutApi.saveSelfPickup(pickupForm);
        pickupData = { ...pickupForm, address_id: response.address_id ? Number(response.address_id) : undefined };
        setSavedPickup(pickupData);
      }
      await postUpdate(pickupData);
    } catch (error) {
      void notify.toast(errorMessage(error) || t('Unable to update subscription'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const cancel = () => {
    if (cardFormMode) return setCardFormMode(null);
    if (pickupEditing && pickup?.receiver) {
      setPickupDirty(false);
      return setPickupEditing(false);
    }
    onClose();
  };

  const s = orderSummary(order);
  const saveLabel =
    saving || cardSaving
      ? t('Saving…')
      : cardFormMode
        ? cardFormMode === 'edit'
          ? t('Update Card')
          : t('Save Card')
        : mode === 'self_pickup' && pickupEditing
          ? t('Save Pickup Details')
          : t('Save Changes');

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
      noValidate
    >
      <div className="mb-5 flex items-center gap-3.5 pr-10">
        <ItemImage src={productImage(order)} alt="" className="size-14 rounded-[10px] border-0 bg-[#f5f7f9] p-1.5" />
        <div className="min-w-0">
          <h3 className="mb-0.5 text-lg font-bold text-[#1e1e2f]">{t('Edit Subscription')}</h3>
          <p className="truncate text-[13px] text-[#888]">{order.product?.product_name || '—'}</p>
        </div>
      </div>

      <div role="tablist" aria-label={t('Edit Subscription')} className="mb-5 flex gap-1 rounded-xl bg-[#f5f7f9] p-1">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            onClick={() => setTab(item.key)}
            className={cn(
              'flex flex-1 cursor-pointer flex-col items-center rounded-[10px] px-1.5 py-2.5 text-[11px] font-semibold transition-colors',
              tab === item.key ? 'bg-white text-[#356186] shadow-[0_2px_8px_rgba(0,0,0,.08)]' : 'text-[#888] hover:bg-[#e6eef5]',
            )}
          >
            {t(item.label)}
          </button>
        ))}
      </div>

      <div role="tabpanel" className="min-h-[200px]">
        {tab === 'recurrence' && (
          <>
            <p className="mb-4 text-[13px] text-[#888]">{t('Choose how often you want this product delivered.')}</p>
            {offers.isPending ? (
              <p className="flex items-center gap-2 py-6 text-[13px] text-[#888]">
                <span className="size-4 animate-spin rounded-full border-2 border-[#9bb4c9] border-t-[#356186]" aria-hidden />
                {t('Loading available plans…')}
              </p>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {options.map((option) => {
                  const active = sameId(option.recurrence_id, effectiveRecurrenceId);
                  return (
                    <button
                      key={String(option.recurrence_id)}
                      type="button"
                      aria-pressed={active}
                      onClick={() => selectPlan(option)}
                      className={cn(
                        'flex cursor-pointer flex-col gap-2 rounded-xl border-2 px-4 py-3.5 text-left transition-colors',
                        active ? 'border-[#356186] bg-[#f3f7fa]' : 'border-[#e6e8eb] hover:border-[#9bb4c9] hover:bg-[#f8fafb]',
                      )}
                    >
                      <span className="flex flex-col gap-0.5">
                        <span className={cn('text-sm font-bold', active ? 'text-[#356186]' : 'text-[#1e1e2f]')}>{option.recurrence_title}</span>
                        {option.recurrence_days ? (
                          <span className="text-[11px] text-[#888]">
                            {t('Every')} {option.recurrence_days} {t(option.recurrence_days > 1 ? 'days' : 'day')}
                          </span>
                        ) : null}
                      </span>
                      <span className="flex flex-wrap gap-1.5">
                        {option.first_order_value != null && (
                          <span className="rounded-full bg-[#fef9c3] px-2 py-0.5 text-[10.5px] font-bold text-[#854d0e]">
                            {t('1st')}: {formatDiscount(option.first_order_value, option.first_order_type)}
                          </span>
                        )}
                        {option.recurring_value != null && (
                          <span className="rounded-full bg-[#dcfce7] px-2 py-0.5 text-[10.5px] font-bold text-[#166534]">
                            {t('Then')}: {formatDiscount(option.recurring_value, option.recurring_type)}
                          </span>
                        )}
                      </span>
                      {active && <SelectedTag />}
                    </button>
                  );
                })}
                {!options.length && <p className="py-4 text-[13px] text-[#888]">{t('No recurrence plans available for this product.')}</p>}
              </div>
            )}
            {basePlan.recurrence_title && (
              <CurrentValue>
                {t('Currently')}: <strong className="text-[#356186]">{basePlan.recurrence_title}</strong>
                {basePlan.recurrence_days ? ` (${t('every')} ${basePlan.recurrence_days} ${t('days')})` : ''}
              </CurrentValue>
            )}
          </>
        )}

        {tab === 'quantity' && (
          <>
            <p className="mb-4 text-[13px] text-[#888]">{t('Update how many units you receive per delivery.')}</p>
            <div className="mb-5 flex w-fit items-center overflow-hidden rounded-xl border-2 border-[#e6e8eb]">
              <button
                type="button"
                aria-label={t('Decrease quantity')}
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="size-12 cursor-pointer bg-[#f5f7f9] text-xl font-light text-[#356186] hover:bg-[#e6eef5]"
              >
                −
              </button>
              <span aria-live="polite" className="min-w-16 bg-white px-2 text-center text-xl leading-[48px] font-bold text-[#1e1e2f]">
                {quantity}
              </span>
              <button
                type="button"
                aria-label={t('Increase quantity')}
                onClick={() => setQuantity(quantity + 1)}
                className="size-12 cursor-pointer bg-[#f5f7f9] text-xl font-light text-[#356186] hover:bg-[#e6eef5]"
              >
                +
              </button>
            </div>
            <QuantityBreakdown summary={s} grossTotal={grossTotal} totalPrice={totalPrice} />
            {qtyChanged && (
              <p className="mt-2.5 rounded-lg border border-[#bfdbfe] bg-[#eff6ff] px-3.5 py-2.5 text-xs text-[#1d4ed8]">
                {t('New amount will be charged on the next billing cycle.')}
              </p>
            )}
            <CurrentValue>
              {t('Currently')}:{' '}
              <strong className="text-[#356186]">
                {order.quantity || 1} {t(Number(order.quantity) > 1 ? 'units' : 'unit')}
              </strong>{' '}
              {t('at')} <strong className="text-[#356186]">${money(originalTotal)}</strong> {t('per delivery')}
            </CurrentValue>
          </>
        )}

        {tab === 'address' && (
          <>
            <p className="mb-4 text-[13px] text-[#888]">{t('Choose delivery type for this subscription.')}</p>
            <div className="mb-[18px] flex gap-2.5">
              {DELIVERY_MODES.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={mode === option.value}
                  onClick={() => setMode(option.value)}
                  className={cn(
                    'flex flex-1 cursor-pointer flex-col items-center gap-1 rounded-xl border-2 px-2 py-3.5 text-xs font-semibold transition-colors',
                    mode === option.value
                      ? 'border-[#356186] bg-[#f3f7fa] text-[#356186]'
                      : 'border-[#e6e8eb] bg-[#f8f9fb] text-[#565959] hover:border-[#9bb4c9] hover:text-[#356186]',
                  )}
                >
                  {t(option.name)}
                  {mode === option.value && <span className="mt-1 text-[10.5px] font-bold">{t('Selected')}</span>}
                </button>
              ))}
            </div>

            {mode === 'self_pickup' ? (
              pickup?.receiver && !pickupEditing ? (
                <div className="rounded-xl border border-[#e6e8eb] bg-[#f3f7fa] px-[18px] py-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                    <strong className="text-[13px]">{t('Self pickup details')}</strong>
                    <OutlineButton
                      onClick={() => {
                        setPickupDirty(false);
                        setPickupEditing(true);
                      }}
                    >
                      {t('Edit')}
                    </OutlineButton>
                  </div>
                  <PickupRow label={t('Receiver')}>{pickup.receiver}</PickupRow>
                  {pickup.receiver_email && <PickupRow label={t('Email')}>{pickup.receiver_email}</PickupRow>}
                  {pickup.identification_no && <PickupRow label={t('ID No')}>{pickup.identification_no}</PickupRow>}
                  {pickup.phone_number && (
                    <PickupRow label={t('Phone')}>
                      {pickup.calling_code} {pickup.phone_number}
                    </PickupRow>
                  )}
                  {pickup.pickup_date && <PickupRow label={t('Pickup Date')}>{mediumDate(pickup.pickup_date, language)}</PickupRow>}
                  {pickup.pickup_from && (
                    <PickupRow label={t('Time')}>
                      {pickup.pickup_from} – {pickup.pickup_to}
                    </PickupRow>
                  )}
                </div>
              ) : (
                <PickupFields
                  value={pickupForm}
                  onChange={(next) => {
                    setPickupForm(next);
                    setPickupDirty(true);
                  }}
                />
              )
            ) : (
              <>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                  <p className="min-w-[180px] flex-1 text-[13px] text-[#888]">{t('Select a saved address, or add a new one here.')}</p>
                  <OutlineButton onClick={() => setAddressDialog({ address: null })}>+ {t('Add Address')}</OutlineButton>
                </div>
                {selectedAddress && (
                  <Banner
                    name={selectedAddress.full_name ?? ''}
                    line={[selectedAddress.address_1, selectedAddress.city, stateName(selectedAddress.state_name)].filter(Boolean).join(', ')}
                    tag={t('Selected')}
                    onEdit={() => setAddressDialog({ address: selectedAddress })}
                  />
                )}
                {addresses.isPending ? (
                  <p className="py-5 text-[13px] text-[#888]">{t('Loading addresses…')}</p>
                ) : addressList.length ? (
                  <div className="flex flex-col gap-2.5">
                    {addressList.map((address) => {
                      const active = addressId === address.id;
                      return (
                        <div
                          key={address.id}
                          className={cn(
                            'flex items-start gap-3 rounded-xl border-2 px-4 py-3.5 transition-colors',
                            active ? 'border-[#356186] bg-[#f3f7fa]' : 'border-[#e6e8eb] hover:border-[#9bb4c9] hover:bg-[#f8fafb]',
                          )}
                        >
                          <button
                            type="button"
                            aria-pressed={active}
                            onClick={() => setAddressId(address.id)}
                            className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 text-left"
                          >
                            <Radio filled={active} />
                            <span className="min-w-0 flex-1">
                              <span className="mb-1 flex items-center gap-2 text-sm font-bold text-[#1e1e2f]">
                                {address.full_name}
                                {String(address.is_default) === '1' && (
                                  <span className="rounded-full bg-[#dcfce7] px-2 py-px text-[10px] font-semibold text-[#16a34a]">{t('Default')}</span>
                                )}
                              </span>
                              <span className="block text-xs leading-[1.6] text-[#666]">
                                {address.address_1}
                                {address.address ? `, ${address.address}` : ''}
                              </span>
                              <span className="block text-xs leading-[1.6] text-[#666]">
                                {address.city}, {stateName(address.state_name)} {address.zip_code}
                              </span>
                              <span className="block text-xs leading-[1.6] text-[#666]">
                                {address.country_name} · {address.mobile}
                              </span>
                            </span>
                          </button>
                          <OutlineButton onClick={() => setAddressDialog({ address })}>{t('Edit')}</OutlineButton>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <EmptyBox
                    title={t('No saved addresses found')}
                    sub={t('Add an address here to use home delivery for this subscription.')}
                    action={t('Add Address')}
                    onAction={() => setAddressDialog({ address: null })}
                  />
                )}
              </>
            )}
          </>
        )}

        {tab === 'card' && (
          <>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <p className="min-w-[180px] flex-1 text-[13px] text-[#888]">{t('Select a saved card, or add a new one here.')}</p>
              {!cardFormMode && (
                <OutlineButton
                  onClick={() => {
                    setEditingCard(null);
                    setCardFormMode('add');
                  }}
                >
                  + {t('Add Card')}
                </OutlineButton>
              )}
            </div>
            {selectedCard && !cardFormMode && (
              <Banner
                name={`${titleCase(selectedCard.card?.brand)} •••• ${selectedCard.card?.last4 ?? ''}`}
                line={selectedCard.card?.exp_month ? `${t('Expires')} ${selectedCard.card.exp_month}/${selectedCard.card.exp_year}` : ''}
                tag={sameId(selectedCard.id, effectiveOriginalCard) ? t('Current') : t('Selected')}
                onEdit={() => {
                  setEditingCard(selectedCard);
                  setCardFormMode('edit');
                }}
              />
            )}
            {cardFormMode ? (
              <CardForm
                key={`${cardFormMode}-${editingCard?.id ?? 'new'}`}
                mode={cardFormMode}
                card={editingCard}
                submitRef={submitCard}
                onSavingChange={setCardSaving}
                onDone={(id) => {
                  setCardFormMode(null);
                  if (id) setCardId(id);
                }}
              />
            ) : cardList.length ? (
              <div className="flex flex-col gap-2.5">
                {cardList.map((card) => {
                  const active = sameId(card.id, effectiveCardId);
                  return (
                    <div
                      key={card.id}
                      className={cn(
                        'flex items-center gap-3 rounded-xl border-2 px-4 py-3.5 transition-colors',
                        active ? 'border-[#356186] bg-[#f3f7fa]' : 'border-[#e6e8eb] hover:border-[#9bb4c9] hover:bg-[#f8fafb]',
                      )}
                    >
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() => setCardId(card.id)}
                        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                      >
                        <Radio filled={active} />
                        <span className="flex flex-1 flex-col gap-0.5">
                          <span className="text-[13px] font-bold text-[#1e1e2f]">{titleCase(card.card?.brand)}</span>
                          <span className="text-xs tracking-[1px] text-[#666]">•••• •••• •••• {card.card?.last4}</span>
                        </span>
                        <span className="text-xs whitespace-nowrap text-[#888]">
                          {card.card?.exp_month}/{card.card?.exp_year}
                        </span>
                      </button>
                      <OutlineButton
                        onClick={() => {
                          setCardId(card.id);
                          setEditingCard(card);
                          setCardFormMode('edit');
                        }}
                      >
                        {t('Edit')}
                      </OutlineButton>
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyBox
                title={t('No saved cards')}
                sub={t('Add a payment card for recurring charges.')}
                action={t('Add Card')}
                onAction={() => {
                  setEditingCard(null);
                  setCardFormMode('add');
                }}
              />
            )}
          </>
        )}
      </div>

      <div className="mt-6 border-t border-[#eef0f2] pt-4">
        {qtyChanged && (
          <div className="mb-3 flex items-center justify-between">
            <span className="text-[13px] text-[#888]">{t('New total per delivery')}</span>
            <span className="text-xl font-extrabold text-[#356186]">${money(totalPrice)}</span>
          </div>
        )}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={cancel}
            className="flex-1 cursor-pointer rounded-[10px] border-[1.5px] border-[#e6e8eb] bg-white py-3 text-[13px] font-semibold text-[#555] hover:bg-[#f5f7f9]"
          >
            {t('Cancel')}
          </button>
          <button
            type="submit"
            disabled={saving || cardSaving || !(hasChanges || cardFormMode)}
            className="flex-[2] cursor-pointer rounded-[10px] bg-brand-orange py-3 text-[13px] font-bold text-white transition-colors hover:enabled:bg-[#d96c00] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saveLabel}
          </button>
        </div>
      </div>

      {/* React bubbles a nested <dialog>'s close event up the tree: keep it from closing this pop-up. */}
      <div className="contents" {...stopCloseBubbling}>
        <AddressFormDialog
          open={addressDialog !== null}
          onClose={() => setAddressDialog(null)}
          address={addressDialog?.address ?? null}
          onSaved={(id) => {
            // The list reloads by itself (useSaveAddress); select the address just added or edited.
            if (id) setAddressId(id);
          }}
        />
      </div>
    </form>
  );
}

function QuantityBreakdown({ summary: s, grossTotal, totalPrice }: { summary: ReturnType<typeof orderSummary>; grossTotal: number; totalPrice: number }) {
  const { t } = useI18n();
  const row = 'flex items-center justify-between py-[5px] text-[13px]';
  const label = 'flex items-center gap-1 text-[#666]';
  const value = 'font-semibold text-[#1e1e2f]';
  const free = <span className="font-semibold text-[#16a34a]">{t('Free')}</span>;
  return (
    <div className="mb-4 rounded-xl border border-[#d5e0ea] bg-[#f7fafc] px-[18px] py-4">
      <div className={row}>
        <span className={label}>
          {t('Subtotal')}
          {s.itemsQty ? (
            <span className="text-[11px] text-[#999]">
              ({s.itemsQty} {t(Number(s.itemsQty) === 1 ? 'item' : 'items')})
            </span>
          ) : null}
        </span>
        <span className={value}>${money(s.subTotal ?? grossTotal)}</span>
      </div>
      <div className={row}>
        <span className={label}>{t('Delivery')}</span>
        {s.delivery === null || s.delivery === 'free' || num(s.delivery) === 0 ? free : <span className={value}>${money(s.delivery)}</span>}
      </div>
      {!s.isRecurring && num(s.discounts) > 0 && (
        <div className={row}>
          <span className={label}>
            {t('Discount')}
            {s.discountType && <span className="text-[11px] text-[#999]">({s.discountType})</span>}
          </span>
          <span className="font-semibold text-[#16a34a]">− ${money(s.discounts)}</span>
        </div>
      )}
      {s.isRecurring && num(s.firstDisc) > 0 && (
        <div className={row}>
          <span className={label}>{t('Initial order discount')}</span>
          <span className="font-semibold text-[#16a34a]">− ${money(s.firstDisc)}</span>
        </div>
      )}
      {s.isRecurring && num(s.nextDisc) > 0 && (
        <div className={row}>
          <span className={label}>{t('Next order discount')}</span>
          <span className="font-semibold text-[#16a34a]">− ${money(s.nextDisc)}</span>
        </div>
      )}
      {s.taxes !== null && (
        <div className={row}>
          <span className={label}>{t('Estimated Tax')}</span>
          <span className={value}>${money(s.taxes)}</span>
        </div>
      )}
      {num(s.theians) > 0 && (
        <div className={row}>
          <span className={label}>{t('Theians used')}</span>
          <span className="font-semibold text-[#7c3aed]">− ${money(s.theians)}</span>
        </div>
      )}
      <div className="my-2 border-t border-dashed border-[#c5d4e0]" />
      <div className={row}>
        <span className="text-sm font-bold text-[#1e1e2f]">{t('Estimated Total')}</span>
        <span className="text-lg font-extrabold text-[#356186]">${money(s.estTotal ?? totalPrice)}</span>
      </div>
      {s.isRecurring && s.recDetails.length > 0 && (
        <>
          <div className="my-2 border-t border-dashed border-[#c5d4e0]" />
          <p className="mt-1 mb-1.5 text-xs font-bold tracking-[0.04em] text-[#356186] uppercase">{t('Recurring Plan')}</p>
          {s.recDetails.map((plan, index) => (
            <div key={index}>
              <div className="flex justify-between py-[3px] text-xs">
                <span className={label}>{t('Plan')}</span>
                <span className={value}>
                  {plan.recurrence_title}{' '}
                  {plan.recurrence_days ? (
                    <span className="text-[11px] font-normal text-[#999]">
                      ({t('every')} {plan.recurrence_days} {t(plan.recurrence_days === 1 ? 'day' : 'days')})
                    </span>
                  ) : null}
                </span>
              </div>
              {plan.first_order_value != null && (
                <div className="flex justify-between py-[3px] text-xs">
                  <span className={label}>{t('Initial order')}</span>
                  <span className="font-semibold text-[#16a34a]">{formatDiscount(plan.first_order_value, plan.first_order_type)}</span>
                </div>
              )}
              {plan.recurring_value != null && (
                <div className="flex justify-between py-[3px] text-xs">
                  <span className={label}>{t('Recurring')}</span>
                  <span className="font-semibold text-[#16a34a]">{formatDiscount(plan.recurring_value, plan.recurring_type)}</span>
                </div>
              )}
            </div>
          ))}
        </>
      )}
    </div>
  );
}

function PickupFields({ value, onChange }: { value: SelfPickupForm; onChange: (value: SelfPickupForm) => void }) {
  const { t } = useI18n();
  const today = new Date().toISOString().slice(0, 10);
  const input =
    'h-10 w-full rounded-md border border-[#d5d9d9] bg-white px-2.5 text-[13px] font-normal text-[#0f1111] focus:border-[#356186] focus:shadow-[0_0_0_3px_rgba(53,97,134,0.12)] focus:outline-none';
  const field = (key: keyof SelfPickupForm, label: string, type = 'text', extra: { min?: string } = {}) => (
    <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#565959]">
      {label} *
      <input type={type} value={value[key]} onChange={(event) => onChange({ ...value, [key]: event.target.value })} className={input} {...extra} />
    </label>
  );
  return (
    <div className="mt-2">
      <p className="mb-4 text-[13px] text-[#888]">{t('Add or update self pickup details for this subscription.')}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {field('receiver', t('Receiver'))}
        {field('identification_no', t('Identification No'))}
        {field('receiver_email', t('Email'), 'email')}
        <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#565959]">
          {t('Phone')} *
          <span className="flex gap-2">
            <input
              type="text"
              aria-label={t('Country code')}
              value={value.calling_code}
              onChange={(event) => onChange({ ...value, calling_code: event.target.value })}
              className={cn(input, 'w-[72px] shrink-0')}
            />
            <input type="tel" value={value.phone_number} onChange={(event) => onChange({ ...value, phone_number: event.target.value })} className={input} />
          </span>
        </label>
        {field('pickup_date', t('Pickup Date'), 'date', { min: today })}
        {field('pickup_from', t('Pickup From'), 'time')}
        {field('pickup_to', t('Pickup To'), 'time')}
      </div>
    </div>
  );
}

function OutlineButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="h-[34px] shrink-0 cursor-pointer rounded-md border border-[#356186] bg-white px-3 text-xs font-semibold whitespace-nowrap text-[#356186] hover:bg-[#356186] hover:text-white"
    >
      {children}
    </button>
  );
}

function Banner({ name, line, tag, onEdit }: { name: string; line: string; tag: string; onEdit: () => void }) {
  const { t } = useI18n();
  return (
    <div className="mb-3.5 flex items-center gap-2.5 rounded-[10px] border-[1.5px] border-[#c5d4e0] bg-[#f3f7fa] px-3.5 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-bold text-[#0f1111]">{name}</p>
        {line && <p className="text-xs text-[#666]">{line}</p>}
      </div>
      <OutlineButton onClick={onEdit}>{t('Edit')}</OutlineButton>
      <span className="rounded-full bg-[#356186] px-2.5 py-0.5 text-[11px] font-bold text-white">{tag}</span>
    </div>
  );
}

function EmptyBox({ title, sub, action, onAction }: { title: string; sub: string; action: string; onAction: () => void }) {
  return (
    <div className="px-4 py-8 text-center">
      <p className="mb-1.5 text-[15px] font-bold text-[#1e1e2f]">{title}</p>
      <p className="mb-4 text-[13px] text-[#888]">{sub}</p>
      <button
        type="button"
        onClick={onAction}
        className="inline-block cursor-pointer rounded-[10px] bg-brand-orange px-6 py-2.5 text-[13px] font-bold text-white hover:bg-[#d96c00]"
      >
        + {action}
      </button>
    </div>
  );
}

function Radio({ filled }: { filled: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        'mt-0.5 block size-[18px] shrink-0 rounded-full border-2 transition-colors',
        filled ? 'border-[#356186] bg-[#356186]' : 'border-[#9bb4c9] bg-white',
      )}
    />
  );
}

function SelectedTag() {
  const { t } = useI18n();
  return <span className="self-start rounded-full border border-[#9bb4c9] bg-white px-2 py-0.5 text-[10.5px] font-bold text-[#356186]">{t('Selected')}</span>;
}

function CurrentValue({ children }: { children: ReactNode }) {
  return <p className="mt-3.5 rounded-lg bg-[#f5f7f9] px-3.5 py-2.5 text-[13px] text-[#555]">{children}</p>;
}

function PickupRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex gap-2 py-[5px] text-[13px]">
      <span className="min-w-[110px] font-semibold text-[#555]">{label}</span>
      <span className="text-[#0f1111]">{children}</span>
    </div>
  );
}
