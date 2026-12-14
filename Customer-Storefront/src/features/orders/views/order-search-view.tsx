'use client';

import { useT } from '@/i18n/i18n-provider';
import { useHydrated } from '@/lib/use-hydrated';
import { DotLoader } from '../components/list-controls';
import { OrderCard } from '../components/order-card';
import { useOrderSearch } from '../hooks';
import { groupOrders } from '../utils';

/** /order/orderSearch/:query: orders matching the "Search All Orders" box (Angular: OrderSearchComponent). */
export function OrderSearchView({ keywords }: { keywords: string }) {
  const t = useT();
  const hydrated = useHydrated();
  const query = useOrderSearch(keywords);
  if (!hydrated || (keywords && query.isPending)) return <DotLoader />;
  const groups = groupOrders(query.data ?? []);

  return (
    <div className="relative min-h-[320px]">
      <p className="pt-2.5 pb-3.5 text-[13px] text-[#0f1111]">
        {t('Results for')} &ldquo;{keywords}&rdquo;: {groups.length}
      </p>
      {groups.length === 0 ? (
        <p className="my-12 text-center text-sm text-[#565959]">{t('You have not placed any orders.')}</p>
      ) : (
        <div className="flex flex-col gap-4">
          {groups.map((group) => (
            <OrderCard key={group.orderId} orderId={group.orderId} items={group.items} variant="all" />
          ))}
        </div>
      )}
    </div>
  );
}
