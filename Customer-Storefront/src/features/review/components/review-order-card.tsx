/* eslint-disable @next/next/no-img-element -- product photos come from the API bucket */
import { storageImageUrl } from '@/features/products/utils';
import { useI18n } from '@/i18n/i18n-provider';
import type { ReviewOrderDetail } from '../api';

const orderDate = (value: string | undefined, language: string) => {
  const date = value ? new Date(value.replace(' ', 'T')) : null;
  return date && !Number.isNaN(date.getTime())
    ? date.toLocaleDateString(language === 'es' ? 'es-PA' : 'en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : (value ?? '');
};

/** Left "Product Details" card: the order line being reviewed. */
export function ReviewOrderCard({ detail }: { detail: ReviewOrderDetail | null }) {
  const { t, language } = useI18n();
  const first = detail?.gallery?.[0];
  const image = first?.image_name
    ? storageImageUrl(first.image_name, first.dir_name || detail?.featured_dir_name)
    : storageImageUrl(detail?.featured_image_name, detail?.featured_dir_name);
  const rows: [string, string | number | undefined][] = detail
    ? [
        ['Price', `$${detail.price ?? ''}`],
        ['Quantity', detail.quantity],
        ['Sold By', detail.store_name],
        ['Ordered On', orderDate(detail.orderDate, language)],
        ['Ordered Id', detail.custom_order_id],
        ['Status', detail.status],
      ]
    : [];

  return (
    <div className="rounded-t-[5px] border border-[#e2e2e2]">
      <h2 className="rounded-t-[5px] bg-[#e2e2e2] px-[15px] py-2.5 text-[15px] font-semibold">{t('Product Details')}</h2>
      {detail && (
        <div className="p-[15px]">
          <div className="grid h-[150px] place-items-center">{image && <img src={image} alt="" className="max-h-full max-w-full" />}</div>
          <p className="text-base text-[#346185]">{detail.product_name}</p>
          <ul className="mt-2.5 space-y-[5px] text-sm">
            {rows.map(([label, value]) => (
              <li key={label}>
                <strong className="font-medium">{t(label)}:</strong>
                <span className="ml-[5px]">{value}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
