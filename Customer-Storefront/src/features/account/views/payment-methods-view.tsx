'use client';

import Link from 'next/link';
import { ROUTES } from '@/config/routes';
import { forgetDefaultCardId, resolveDefaultCardId, storeDefaultCardId } from '@/features/payment/cards';
import { CardBrand } from '@/features/payment/components/card-brand';
import { useCardActions, useSavedCards } from '@/features/payment/hooks';
import type { SavedCard } from '@/features/payment/types';
import { useT } from '@/i18n/i18n-provider';
import { errorMessage } from '@/lib/api/types';
import { cn } from '@/lib/cn';
import { titleCase } from '@/lib/format';
import { notify } from '@/lib/notify';
import { useHydrated } from '@/lib/use-hydrated';

const heading = 'mb-[3px] text-[11px] leading-[13px] tracking-[1px] text-[#94969f] uppercase';

function CardTile({
  card,
  isDefault,
  busy,
  onRemove,
  onMakeDefault,
}: {
  card: SavedCard;
  isDefault: boolean;
  busy: boolean;
  onRemove: () => void;
  onMakeDefault: () => void;
}) {
  const t = useT();
  return (
    <li
      className={cn(
        'mb-10 w-full rounded-lg border px-5 pt-4 pb-0.5 text-[#3e4152] transition-[border-color,box-shadow] sm:mr-10 sm:ml-5 sm:w-[calc(50%-60px)] lg:w-[40%]',
        isDefault
          ? 'border-brand-orange bg-linear-to-b from-[#fffaf5] to-white to-40% shadow-[0_0_0_1px_rgba(240,121,6,0.2),0_2px_8px_rgba(240,121,6,0.12)]'
          : 'border-[#e8e8ea] bg-white shadow-[0_1px_3px_rgb(40_44_63/18%)]',
      )}
    >
      <p className="mb-2 flex min-h-[22px] items-center">
        {isDefault ? (
          <span className="rounded-full bg-brand-orange px-2.5 py-[3px] text-[11px] font-bold tracking-[0.04em] text-white uppercase">{t('Default')}</span>
        ) : (
          <span className="rounded-full bg-[#f2f2f4] px-2.5 py-[3px] text-[11px] font-semibold tracking-[0.03em] text-[#7a7c85] uppercase">
            {t('Saved card')}
          </span>
        )}
      </p>
      <div className="flex min-h-10 flex-col items-end">
        <CardBrand brand={card.card?.brand} className="mb-[3px]" />
        {card.card?.funding && (
          <p className="text-[11px] leading-[13px] tracking-[1px] text-[#94969f] uppercase">
            {titleCase(card.card.funding)} {t('Card')}
          </p>
        )}
      </div>
      <div className="py-1.5">
        <p className={heading}>{t('Card Number')}</p>
        <p className="text-[22px]">xxxx xxxx xxxx {card.card?.last4}</p>
      </div>
      <div className="flex justify-between gap-3 pt-2.5 pb-4">
        <div className="min-w-0 break-words">
          <p className={heading}>{t('Name On Card')}</p>
          <p className="text-[17px] uppercase">{card.billing_details?.name}</p>
        </div>
        <div className="text-right">
          <p className={heading}>{t('Validity')}</p>
          <p className="text-[17px]">
            {card.card?.exp_month}/{card.card?.exp_year}
          </p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-[#eaeaec] py-2.5">
        <button
          type="button"
          disabled={busy}
          onClick={onRemove}
          className="cursor-pointer py-2 text-[13px] font-semibold text-brand-orange uppercase disabled:opacity-60"
        >
          {t('Remove')}
        </button>
        <button
          type="button"
          disabled={isDefault || busy}
          onClick={onMakeDefault}
          className={cn(
            'rounded-md border px-3 py-2 text-xs leading-5 font-bold',
            isDefault
              ? 'cursor-default border-[#69d873] bg-[#edf9ef] text-[#2f8f3a]'
              : 'cursor-pointer border-brand-orange bg-white text-brand-orange hover:bg-[#fff4eb] disabled:opacity-60',
          )}
        >
          {isDefault ? t('Default card') : t('Set as default')}
        </button>
      </div>
    </li>
  );
}

/** /myaccount/payment-methods — saved cards (Angular: PaymentMethodsListComponent). */
export function PaymentMethodsView() {
  const t = useT();
  const { data: cards, isPending: loading } = useSavedCards();
  const hydrated = useHydrated();
  const isPending = loading || !hydrated;
  const { makeDefault, remove } = useCardActions();
  const list = cards ?? [];
  const defaultId = resolveDefaultCardId(list);
  const busy = makeDefault.isPending || remove.isPending;
  const addButton =
    'block w-[180px] rounded border border-[#d4d5d9] p-3 text-center font-extrabold text-brand-orange uppercase hover:no-underline hover:bg-[#fff8f1]';

  const onRemove = async (card: SavedCard) => {
    const confirmed = await notify.confirm(t('Remove card'), `${t('Remove this card ending in')} ${card.card?.last4}?`, t('Remove'), t('Cancel'));
    if (!confirmed) return;
    remove.mutate(card.id, {
      onSuccess: (response) => {
        forgetDefaultCardId(card.id);
        void notify.toast(response.message || t('Card removed successfully'));
      },
      onError: (error) => void notify.toast(errorMessage(error) || t('Could not remove card'), 'error'),
    });
  };
  const onMakeDefault = (card: SavedCard) =>
    makeDefault.mutate(card.id, {
      onSuccess: (response) => {
        storeDefaultCardId(card.id);
        void notify.toast(response.message || t('Default payment method updated'));
      },
      onError: (error) => void notify.toast(errorMessage(error) || t('Could not set default card'), 'error'),
    });

  if (isPending) {
    return (
      <div aria-busy className="grid gap-10 md:grid-cols-2">
        {[0, 1].map((i) => (
          <div key={i} className="h-[210px] animate-pulse rounded-lg border border-[#e8e8ea] bg-neutral-50" />
        ))}
      </div>
    );
  }

  if (!list.length) {
    return (
      <div className="rounded border border-[#e2e2e2] px-6 py-14 text-center">
        <p className="mb-2 text-lg font-bold text-[#282c3f]">{t('Save your credit/ debit cards')}</p>
        <p className="mb-6 text-sm text-[#7e818c]">{t("It's convenient to pay with saved cards. Your card information will be secure.")}</p>
        <Link href={ROUTES.addPaymentMethod} className={cn(addButton, 'mx-auto')}>
          {t('Add Card')}
        </Link>
      </div>
    );
  }

  // Default card first, like checkout.
  const sorted = [...list].sort((a, b) => Number(b.id === defaultId) - Number(a.id === defaultId));
  return (
    <>
      <div className="mt-2.5 mb-[30px] flex h-[42px] items-start justify-between">
        <h2 className="mt-2.5 ml-5 text-lg leading-5 font-extrabold max-sm:ml-0">{t('Saved Cards')}</h2>
        <Link href={ROUTES.addPaymentMethod} className={addButton}>
          {t('Add Card')}
        </Link>
      </div>
      <ul className="flex flex-wrap">
        {sorted.map((card) => (
          <CardTile
            key={card.id}
            card={card}
            isDefault={card.id === defaultId}
            busy={busy}
            onRemove={() => void onRemove(card)}
            onMakeDefault={() => onMakeDefault(card)}
          />
        ))}
      </ul>
    </>
  );
}
