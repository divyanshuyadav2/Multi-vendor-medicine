'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { ROUTES } from '@/config/routes';
import { useT } from '@/i18n/i18n-provider';
import { api } from '@/lib/api/client';
import type { ProductDetails } from '../types';

interface SameSaltPeer {
  id: number;
  product_name: string;
  slug: string;
  brand: string;
  manufacturer: string;
  salt: string;
  division: string;
  dosage_form: string;
  prescription_required: boolean;
  mrp: number;
  price: number;
  packing: string;
}

export function MedicineMeta({ product }: { product: ProductDetails }) {
  const t = useT();
  const hasMeta =
    product.prescription_required !== undefined && product.prescription_required !== null ||
    product.brand ||
    product.hsn_code ||
    product.storage_instructions ||
    product.division ||
    product.salt ||
    product.manufacturer ||
    product.composition ||
    product.dosage_form ||
    (product.packings && product.packings.length > 0);

  if (!hasMeta) return null;

  return (
    <div className="mt-3 space-y-2.5 rounded-lg border border-[#e5e7eb] bg-[#f8fafc] p-3 text-[13px]">
      <div className="flex flex-wrap items-center gap-2">
        {product.prescription_required === true && (
          <span className="rounded bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
            {t('Rx Required')}
          </span>
        )}
        {product.prescription_required === false && (
          <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">
            {t('OTC Medicine')}
          </span>
        )}
        {product.division && (
          <span className="rounded bg-teal-100 px-2 py-0.5 text-xs font-medium text-teal-800">
            {t('Division')}: {product.division.name}
          </span>
        )}
        {product.dosage_form && (
          <span className="rounded bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-700">
            {product.dosage_form}
          </span>
        )}
      </div>

      {product.salt && (
        <p className="text-slate-700">
          <strong className="text-slate-900">{t('Salt')}:</strong> {product.salt.name}
        </p>
      )}
      {product.composition && (
        <p className="text-slate-700">
          <strong className="text-slate-900">{t('Composition')}:</strong> {product.composition}
        </p>
      )}
      {product.brand && (
        <p className="text-slate-700">
          <strong className="text-slate-900">{t('Brand')}:</strong> {product.brand}
        </p>
      )}
      {product.manufacturer && (
        <p className="text-slate-700">
          <strong className="text-slate-900">{t('Manufacturer')}:</strong> {product.manufacturer}
        </p>
      )}
      {product.hsn_code && (
        <p className="text-slate-700">
          <strong className="text-slate-900">{t('HSN Code')}:</strong> {product.hsn_code}
        </p>
      )}
      {product.storage_instructions && (
        <p className="text-slate-700">
          <strong className="text-slate-900">{t('Storage')}:</strong> {product.storage_instructions}
        </p>
      )}

      {product.packings && product.packings.length > 0 && (
        <div className="pt-1">
          <p className="mb-1.5 font-semibold text-slate-900">{t('Available Packings & Batches')}:</p>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {product.packings.map((pk) => (
              <div
                key={pk.id}
                className="flex items-center justify-between rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
              >
                <div>
                  <span className="font-semibold text-slate-900">{pk.packing_name}</span>
                  {pk.batch_number && <span className="ml-1.5 text-slate-500">{t('Batch')}: {pk.batch_number}</span>}
                  {pk.expiry_date && <span className="block text-[11px] text-slate-500">{t('Exp')}: {pk.expiry_date}</span>}
                </div>
                <div className="text-right">
                  <span className="font-bold text-teal-700">₹{pk.price}</span>
                  {pk.mrp && <span className="ml-1 text-[11px] text-slate-400 line-through">₹{pk.mrp}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function SameSaltBrands({ productId, saltName }: { productId: number; saltName?: string | null }) {
  const t = useT();
  const { data = [] } = useQuery({
    queryKey: ['product', 'same-salt', productId],
    queryFn: async () => {
      const res = await api.get<{ records?: SameSaltPeer[]; data?: SameSaltPeer[] }>(`product/same-salt/${productId}`);
      return res.records ?? res.data ?? [];
    },
    enabled: Boolean(saltName),
  });

  if (!saltName || data.length === 0) return null;

  return (
    <section className="mt-6 rounded-lg border border-[#e5e7eb] bg-white p-4">
      <h2 className="mb-3 text-[18px] font-bold text-slate-900">
        {t('Same Salt, Different Brands')} ({saltName})
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {data.map((peer) => (
          <Link
            key={peer.id}
            href={ROUTES.product(peer.slug)}
            className="flex flex-col justify-between rounded-lg border border-slate-200 p-3 transition hover:border-teal-600"
          >
            <div>
              <p className="font-semibold text-slate-900">{peer.product_name}</p>
              <p className="text-xs text-slate-600">{peer.manufacturer || peer.brand}</p>
              {peer.packing && <p className="mt-1 text-xs text-teal-700">{peer.packing}</p>}
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-sm font-bold text-slate-900">₹{peer.price.toFixed(2)}</span>
              {peer.mrp > peer.price && (
                <span className="text-xs text-slate-400 line-through">₹{peer.mrp.toFixed(2)}</span>
              )}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
