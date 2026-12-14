'use client';

import { useT } from '@/i18n/i18n-provider';
import { useHydrated } from '@/lib/use-hydrated';
import { DotLoader, ListToolbar, Paginator, useListParams } from '../components/list-controls';
import { OrderCard, type OrderCardVariant } from '../components/order-card';
import { useOrders } from '../hooks';
import type { OrderFilter, OrderItem } from '../types';
import { groupOrders } from '../utils';

/**
 * What each tab asks my-orders for, and what it keeps (Angular: OrdersList /
 * OpenOrders / ClosedOrders / CancelledOrders components).
 */
const TAB: Record<OrderCardVariant, { filter: OrderFilter; keep?: (item: OrderItem) => boolean }> = {
  all: { filter: 'all' },
  open: { filter: 'open' },
  // "close" also returns cancelled items; Closed Orders shows the delivered ones.
  closed: { filter: 'close', keep: (item) => item.status === 'delivered' },
  cancelled: { filter: 'cancel' },
  // Angular's tab reused the cancelled list; here it lists delivered products to review (or edit the review).
  reviews: { filter: 'close', keep: (item) => item.status === 'delivered' },
};

/** /order/orders-history, open-orders, closed-orders, cancelled-orders and review. */
export function OrdersListView({ variant }: { variant: OrderCardVariant }) {
  const t = useT();
  const hydrated = useHydrated();
  const { days, page, pageSize, setDays, setPage, setPageSize } = useListParams();
  const { filter, keep } = TAB[variant];
  const query = useOrders({ filter, days, page, pageSize });

  const items = (query.data?.items ?? []).filter((item) => !keep || keep(item));
  // Tabs that drop items on this side count what they show (Angular used orderList.length there).
  const total = keep ? items.length : (query.data?.total ?? 0);
  const groups = groupOrders(items);

  return (
    <>
      <Paginator total={keep ? items.length : total} page={page} pageSize={pageSize} onPage={setPage} onPageSize={setPageSize} />
      {!hydrated || query.isPending || query.isPlaceholderData ? (
        <DotLoader />
      ) : (
        <div className="relative min-h-[320px]">
          <ListToolbar total={total} days={days} onDaysChange={setDays} />
          {query.isError ? (
            <p className="my-12 text-center text-sm text-[#565959]">{t('Unable to load your orders. Please try again.')}</p>
          ) : groups.length === 0 ? (
            <p className="my-12 text-center text-sm text-[#565959]">{t('You have not placed any orders.')}</p>
          ) : (
            <div className="flex flex-col gap-4">
              {groups.map((group) => (
                <OrderCard key={group.orderId} orderId={group.orderId} items={group.items} variant={variant} />
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
