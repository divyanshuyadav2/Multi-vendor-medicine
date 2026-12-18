'use client';

import { useState, type ReactNode } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { formatPrice, storageImageUrl } from '@/features/products/utils';
import { offerForProduct } from '@/features/recurring/api';
import { useRecurringStore } from '@/features/recurring/store';
import type { RecurringOffer } from '@/features/recurring/types';
import { applyDiscount, formatDiscount, selectionFor } from '@/features/recurring/utils';
import { useT } from '@/i18n/i18n-provider';
import { errorMessage } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { notify } from '@/lib/notify';
import { useAddToCart } from '../hooks';
import { productPrice, quantityLimits, stockState } from '../pricing';
import type { AttributeGroup, ProductDetails } from '../types';

interface PurchasePanelProps {
  /** Product with the chosen variant applied. */
  product: ProductDetails;
  variantId: number | null;
  groups: AttributeGroup[];
  selected: Record<number, number>;
  onSelect: (attributeId: number, valueId: number) => void;
  offers: RecurringOffer[];
  offersLoading: boolean;
  onLists: () => void;
  /** Width classes of the info column (it shares the row with the gallery). */
  columnClass: string;
  /** Top of the info column: name, rating, store info. */
  children: ReactNode;
}

function AttributePicker({
  group,
  value,
  invalid,
  onSelect,
}: {
  group: AttributeGroup;
  value?: number;
  invalid: boolean;
  onSelect: (valueId: number) => void;
}) {
  const t = useT();
  const isColor = group.name.toLowerCase() === 'color';
  return (
    <li>
      <fieldset className="relative z-[2] mt-2.5 flex w-full flex-wrap items-start max-sm:mt-3.5 max-sm:flex-col">
        <legend className="sr-only">{group.name}</legend>
        <strong aria-hidden className="mr-2.5 min-w-[70px] flex-none pt-1.5 text-[15px] max-sm:mb-1 max-sm:pt-0">
          {group.name}:
        </strong>
        <div className="relative z-[2] flex min-w-0 flex-1 flex-wrap">
          {group.values.map((option) => {
            const image = isColor ? storageImageUrl(option.image_name, option.dir_name) : null;
            const active = option.attribute_value_id === value;
            return (
              <button
                key={option.attribute_value_id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelect(option.attribute_value_id)}
                className={cn(
                  'mr-[5px] mb-[5px] flex-none cursor-pointer rounded-[3px]',
                  image ? 'inline-flex items-center px-2 py-1' : 'inline-block p-[5px]',
                  active ? 'border-2 border-[#2874f0] text-[#2874f0]' : 'border border-[#e2e2e2]',
                )}
              >
                {image && <Image src={image} alt="" width={28} height={28} className="mr-1.5 size-7 shrink-0 rounded-[2px] object-cover" />}
                <span className={cn('block text-[14px] font-bold', !image && 'px-2.5 py-px')}>{option.attribute_value_name}</span>
              </button>
            );
          })}
        </div>
      </fieldset>
      {invalid && (
        <p role="alert" className="-ml-[5px] text-[#f10505]">
          {t('Please select')} {group.name}
        </p>
      )}
    </li>
  );
}

/** Angular: .amz-qty, a pill stepper; the number can also be typed. */
function QtyStepper({
  value,
  min,
  max,
  onChange,
  onLimit,
  className,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  onLimit: (limit: 'min' | 'max') => void;
  className?: string;
}) {
  const t = useT();
  const [draft, setDraft] = useState<string | null>(null);
  const step = (delta: number) => {
    const next = value + delta;
    if (next < min) return onLimit('min');
    if (next > max) return onLimit('max');
    onChange(next);
  };
  const commit = () => {
    if (draft === null) return;
    const typed = Number.parseInt(draft, 10);
    setDraft(null);
    if (Number.isNaN(typed)) return;
    if (typed < min) onLimit('min');
    if (typed > max) onLimit('max');
    onChange(Math.min(max, Math.max(min, typed)));
  };
  const shown = draft ?? String(value);
  const button = (limit: boolean) =>
    cn(
      'flex size-8 cursor-pointer items-center justify-center bg-[#f0f0f0] text-[15px] text-black transition-colors',
      limit ? 'cursor-not-allowed opacity-40' : 'hover:bg-[#e0e0e0]',
    );
  return (
    <div className={cn('mb-2.5 flex w-fit items-center overflow-hidden rounded-[20px] border border-[#ccc]', className)}>
      <button
        type="button"
        onClick={() => step(-1)}
        aria-label={t('Decrease quantity')}
        title={value <= min ? `${t('Minimum quantity is')} ${min}` : undefined}
        className={button(value <= min)}
      >
        &#8722;
      </button>
      <input
        type="number"
        inputMode="numeric"
        aria-label={t('Quantity')}
        min={min}
        max={max}
        value={shown}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => event.key === 'Enter' && commit()}
        style={{ width: `${Math.max(34, shown.length * 9 + 8)}px` }}
        className="[appearance:textfield] bg-transparent text-center text-[14px] font-semibold text-[#111] [&::-webkit-inner-spin-button]:appearance-none"
      />
      <button
        type="button"
        onClick={() => step(1)}
        aria-label={t('Increase quantity')}
        title={value >= max ? `${t('Maximum quantity is')} ${max}` : undefined}
        className={button(value >= max)}
      >
        &#43;
      </button>
    </div>
  );
}

const pill = 'block w-full cursor-pointer rounded-[20px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50';

/** Prices, options, stock and the buy actions (Angular: info column + .amz-panel). */
export function PurchasePanel({ product, variantId, groups, selected, onSelect, offers, offersLoading, onLists, columnClass, children }: PurchasePanelProps) {
  const t = useT();
  const router = useRouter();
  const addToCart = useAddToCart();
  const selectRecurring = useRecurringStore((state) => state.select);
  const clearRecurring = useRecurringStore((state) => state.clear);
  const savedSelection = useRecurringStore((state) => state.selections[product.product_id]);

  const price = productPrice(product);
  const limits = quantityLimits(product, product.total_quantity);
  // A minimum order bigger than the whole stock can never be placed: show it as sold out.
  const shortOfMinimum = Number(product.total_quantity ?? 0) > 0 && limits.min > Number(product.total_quantity);
  const stock = shortOfMinimum ? ({ kind: 'out' } as const) : stockState(product.status, product.total_quantity);
  const blocked = stock.kind === 'unavailable' || stock.kind === 'out';
  const [quantity, setQuantity] = useState(limits.min);
  const [missing, setMissing] = useState<number[]>([]);
  const [pending, setPending] = useState<'cart' | 'buy' | null>(null);

  const offer = offerForProduct(offers, product.product_id);
  const [mode, setMode] = useState<'once' | 'recurring'>(savedSelection && offer ? 'recurring' : 'once');
  const [planId, setPlanId] = useState<number | undefined>(savedSelection?.recurrence_id ?? offer?.plans[0]?.id);
  const plan = offer?.plans.find((item) => item.id === planId) ?? offer?.plans[0];
  const recurringPrice = offer ? applyDiscount(price.list, offer.firstOrder) : price.sale;
  const withPanel = offersLoading || Boolean(offer && plan);

  // Keep the quantity inside the limits when the variant changes.
  const [limitsKey, setLimitsKey] = useState(`${limits.min}-${limits.max}`);
  if (limitsKey !== `${limits.min}-${limits.max}`) {
    setLimitsKey(`${limits.min}-${limits.max}`);
    const clamped = Math.min(limits.max, Math.max(limits.min, quantity));
    if (clamped !== quantity) {
      setQuantity(clamped);
      void notify.toast(`${t('Only')} ${limits.max} ${t('available for this option. Quantity adjusted.')}`, 'info');
    }
  }

  const onLimit = (limit: 'min' | 'max') =>
    void notify.toast(
      limit === 'min'
        ? `${t('Minimum quantity for this product is')} ${limits.min}. ${t("You can't go lower.")}`
        : `${t('Maximum quantity for this product is')} ${limits.max}. ${t("You can't add more.")}`,
      'warning',
    );

  const submit = (action: 'cart' | 'buy') => {
    if (blocked) {
      void notify.toast(stock.kind === 'unavailable' ? t('This product is unavailable.') : t('This product is out of stock.'), 'warning');
      return;
    }
    // Groups with a single value count as chosen.
    const unselected = groups.filter((group) => group.values.length > 1 && selected[group.id] === undefined);
    setMissing(unselected.map((group) => group.id));
    if (unselected.length) return;

    const recurring = mode === 'recurring' && offer && plan;
    setPending(action);
    addToCart.mutate(
      {
        product_id: product.product_id,
        quantity,
        price: recurring ? recurringPrice : price.sale,
        product_variants: variantId ?? 0,
        selected_attribute: groups.map((group) => ({
          attr_id: group.id,
          attribute_value_id: selected[group.id] ?? group.values[0].attribute_value_id,
        })),
        has_any_recurrence: Boolean(offer),
        ...(recurring ? { is_recurring: true, discount_phase: 'first_order', recurring_promo_id: offer.id, recurrence_id: plan.id } : {}),
      },
      {
        onSuccess: (response) => {
          if (recurring) selectRecurring(selectionFor(offer, plan, product));
          else clearRecurring(product.product_id);
          // Angular: Buy Now goes to checkout, Add to Cart goes to the cart.
          if (action === 'buy') router.push(ROUTES.checkoutAddress(product.product_id));
          else {
            void notify.toast(response.message || t('Item successfully added to cart'), 'success');
            router.push(ROUTES.viewCart);
          }
        },
        onError: (error) => void notify.error(errorMessage(error)),
        onSettled: () => setPending(null),
      },
    );
  };

  const stepper = <QtyStepper value={quantity} min={limits.min} max={limits.max} onChange={setQuantity} onLimit={onLimit} />;
  const actions = (
    <>
      {stepper}
      <button
        type="button"
        onClick={() => submit('cart')}
        disabled={blocked || pending !== null}
        aria-busy={pending === 'cart'}
        className={cn(pill, 'mb-2 bg-logo-green-button p-2.5 text-[14px] text-white hover:enabled:bg-logo-green-dark')}
      >
        {t('Add to Cart')}
      </button>
      <button
        type="button"
        onClick={() => submit('buy')}
        disabled={blocked || pending !== null}
        aria-busy={pending === 'buy'}
        className={cn(pill, 'mb-2 bg-logo-navy p-2.5 text-[14px] text-white hover:enabled:bg-logo-navy-light')}
      >
        {t('Buy Now')}
      </button>
      <button
        type="button"
        onClick={onLists}
        disabled={blocked}
        className={cn(pill, 'border border-logo-navy bg-white p-[9px] text-[13.5px] text-logo-navy hover:enabled:bg-[#eef3f9]')}
      >
        <span aria-hidden>&#9825;</span> {t('Add to Lists')}
      </button>
    </>
  );

  const optionCard = (value: 'once' | 'recurring', children: ReactNode) => (
    <label
      className={cn(
        'flex cursor-pointer items-start gap-2.5 border-b border-[#e8e8e8] px-3.5 py-3 transition-colors',
        mode === value ? 'bg-white' : 'bg-[#f3f3f3]',
      )}
    >
      <input
        type="radio"
        name="purchase-type"
        value={value}
        checked={mode === value}
        onChange={() => setMode(value)}
        aria-label={value === 'once' ? t('One-time purchase:') : t('Recurring Purchase')}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className={cn(
          'relative mt-0.5 inline-block size-[18px] shrink-0 rounded-full border-2 transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2',
          mode === value ? 'border-[#f07906] after:absolute after:inset-[3px] after:rounded-full after:bg-[#f07906]' : 'border-[#aaa]',
        )}
      />
      <span className="block min-w-0 flex-1">{children}</span>
    </label>
  );

  // Angular's global `p` adds 15px bottom padding; repeated here where it shows.
  const cardTitle = 'mb-[3px] flex items-center pb-[15px] text-[13.5px] leading-[22px] text-[#111]';
  const tax = <span className="text-[11.5px] text-[#555]">{t('Tax excluded')}</span>;

  return (
    <>
      <div className={cn('relative z-[2] w-full min-w-0 bg-white px-[15px] max-md:mt-4 max-md:px-0', columnClass)}>
        {children}

        <div className="mt-2.5 border-b border-[#e2e2e2] pb-2.5">
          <ul>
            {price.discounted && (
              <li className="text-[15px] text-[#787878]">
                <strong>{t('List Price')}:</strong>
                <span className="ml-[5px] text-[19px] font-bold line-through">{formatPrice(price.list)}</span>
              </li>
            )}
            <li className="text-[15px] text-[#787878]">
              <strong>{t('Price')}:</strong>
              <span className="ml-[5px] text-[19px] font-bold text-[#c00000]">{formatPrice(price.sale)}</span>
              {price.discounted && price.percent > 0 && (
                <span className="ml-2 inline-block rounded-[3px] bg-[#fff0f0] px-2 py-0.5 align-middle text-[12px] font-bold text-[#c00000]">
                  -{price.percent}%
                </span>
              )}
            </li>
            {groups.map((group) => (
              <AttributePicker
                key={group.id}
                group={group}
                value={selected[group.id]}
                invalid={missing.includes(group.id) && selected[group.id] === undefined}
                onSelect={(valueId) => onSelect(group.id, valueId)}
              />
            ))}
            {stock.kind !== 'ok' && (
              <li>
                <span className={cn('mt-2.5 inline-block text-[15px] font-semibold', stock.kind === 'low' ? 'text-[#c45500]' : 'text-[#b12704]')}>
                  {stock.kind === 'unavailable' && t('Unavailable')}
                  {stock.kind === 'out' && t('Out of stock')}
                  {stock.kind === 'low' && `${t('Only')} ${stock.left} ${t('left')}`}
                </span>
              </li>
            )}
          </ul>
        </div>

        {!withPanel && <div className="mt-4">{actions}</div>}
      </div>

      {withPanel && (
        <div className="w-full pr-[15px] pl-3 max-lg:mt-5 max-lg:px-0 lg:w-1/3">
          <div className="overflow-hidden rounded-[8px] border border-[#d5d9d9] bg-white">
            {!offer || !plan ? (
              <p className="px-3.5 py-3 text-[12px] text-[#777]">{t('Loading...')}</p>
            ) : (
              <>
                <fieldset>
                  <legend className="sr-only">{t('Purchase type')}</legend>
                  {optionCard(
                    'recurring',
                    <>
                      <span className={cardTitle}>
                        <Image
                          src="/images/icons/recurring-cart-removebg-preview.png"
                          alt=""
                          width={28}
                          height={22}
                          className="mr-1.5 h-[22px] w-7 shrink-0 object-contain"
                        />
                        <strong>{t('Recurring Purchase')}</strong>
                      </span>
                      <span className="my-0.5 flex flex-wrap items-baseline gap-[5px] pb-[15px] leading-[22px] text-[#525252]">
                        <span className="text-[19px] font-bold text-[#c7511f]">{formatPrice(recurringPrice)}</span>
                        <span className="rounded-[3px] bg-[#fdf0e8] px-[5px] py-px text-[11.5px] font-bold text-[#c7511f]">
                          {t('1st')}: {formatDiscount(offer.firstOrder)} · {t('Then')}: {formatDiscount(offer.recurring)} {t('off')}
                        </span>
                        {tax}
                      </span>
                      {recurringPrice < price.list && (
                        <span className="mb-[5px] block pb-[15px] text-[11.5px] leading-[22px] text-[#888]">
                          <s>{formatPrice(price.list)}</s>
                        </span>
                      )}
                      <ul className="mt-[5px]">
                        {[
                          `${formatDiscount(offer.firstOrder)} ${t('off the first purchase or lowest price')}`,
                          `${formatDiscount(offer.recurring)} ${t('off on all recurring orders')}`,
                          t('Skip, change and cancel anytime'),
                          t('The highest discount will apply if other discounts are available for your item'),
                        ].map((perk) => (
                          <li key={perk} className="mb-[3px] flex items-start gap-1 text-[12.5px] text-[#333]">
                            <span aria-hidden className="shrink-0 font-bold text-[#3a7d44]">
                              &#10003;
                            </span>
                            {perk}
                          </li>
                        ))}
                      </ul>
                      {mode === 'recurring' && (
                        <>
                          {stepper}
                          <span className="mt-2.5 mb-2 block">
                            <span className="mb-[5px] block text-[12px] font-semibold text-[#111]">{t('Purchase')}:</span>
                            <select
                              value={plan.id}
                              onChange={(event) => setPlanId(Number(event.target.value))}
                              aria-label={t('Purchase')}
                              className="w-full cursor-pointer rounded-[6px] border border-[#ccc] bg-white px-2.5 py-[7px] text-[13px] text-[#111] outline-none focus:border-[#3a7d44]"
                            >
                              {offer.plans.map((item) => (
                                <option key={item.id} value={item.id}>
                                  {t(item.title)}
                                </option>
                              ))}
                            </select>
                          </span>
                        </>
                      )}
                    </>,
                  )}
                  {optionCard(
                    'once',
                    <>
                      <span className={cardTitle}>
                        <strong>{t('One-time purchase:')}</strong>
                      </span>
                      <span className="mt-0.5 flex items-baseline gap-1.5 pb-[15px] leading-[22px] text-[#525252]">
                        <span className="text-[19px] font-bold text-[#111]">{formatPrice(price.sale)}</span>
                        {tax}
                      </span>
                    </>,
                  )}
                </fieldset>
                <div className="border-t border-[#e8e8e8] px-3.5 py-3">{actions}</div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Phones: price and the two main buttons stay reachable while scrolling. */}
      <div
        data-sticky-bar
        className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-[#e2e2e2] bg-white px-3 py-2.5 shadow-[0_-2px_8px_rgb(0_0_0/8%)] md:hidden"
      >
        <span className="mr-auto min-w-0">
          <span className="block text-[17px] leading-5 font-bold text-[#c00000]">
            {formatPrice(mode === 'recurring' && offer ? recurringPrice : price.sale)}
          </span>
          {price.discounted && <span className="text-[11px] text-[#787878] line-through">{formatPrice(price.list)}</span>}
        </span>
        <button
          type="button"
          onClick={() => submit('cart')}
          disabled={blocked || pending !== null}
          aria-busy={pending === 'cart'}
          className={cn(pill, 'w-auto shrink-0 bg-logo-green-button px-4 py-2.5 text-[13px] text-white')}
        >
          {t('Add to Cart')}
        </button>
        <button
          type="button"
          onClick={() => submit('buy')}
          disabled={blocked || pending !== null}
          aria-busy={pending === 'buy'}
          className={cn(pill, 'w-auto shrink-0 bg-logo-navy px-4 py-2.5 text-[13px] text-white')}
        >
          {t('Buy Now')}
        </button>
      </div>
    </>
  );
}
