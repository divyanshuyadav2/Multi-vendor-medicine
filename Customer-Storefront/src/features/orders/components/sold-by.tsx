'use client';

import { useCallback, useState } from 'react';
import Image from 'next/image';
import { StoreMapDrawer } from '@/features/shopping-lists/components/store-map-drawer';
import { useT } from '@/i18n/i18n-provider';
import type { OrderItem } from '../types';
import { storeInfo, titleCase } from '../utils';

/** "Sold By: Store", with the store's address, phone and "See Store on Map" on hover (Angular: .infoStore). */
export function SoldBy({ item }: { item: OrderItem }) {
  const t = useT();
  const { address, mobile } = storeInfo(item);
  const [mapAddress, setMapAddress] = useState<string | null>(null);
  const closeMap = useCallback(() => setMapAddress(null), []);
  const row = 'relative min-h-[25px] border-b border-[#f0f0f0] py-2.5 pr-2.5 pl-[45px] last:border-b-0';

  return (
    <div className="mb-1.5 text-[13px] text-[#565959]">
      <strong className="text-[#0f1111]">{t('Sold By')}:</strong>
      <span className="group/store relative ml-1 inline-block">
        <button type="button" className="cursor-pointer text-[#356186] hover:underline">
          {titleCase(item.product?.store_name)}
        </button>
        {(address || mobile) && (
          <span className="absolute top-0 left-1/2 z-[11] hidden w-[min(300px,calc(100vw-48px))] -translate-x-1/2 pt-[25px] group-focus-within/store:block group-hover/store:block">
            <span className="relative block rounded border border-[#007bff75] bg-white text-black shadow-[0_0_10px_-3px_rgb(0_0_0/50%)] before:absolute before:-top-[9px] before:left-[40%] before:size-[17px] before:rotate-[-135deg] before:border-r before:border-b before:border-[#dbdbdb] before:bg-white">
              <ul className="relative">
                {address && (
                  <li className={row}>
                    <Image src="/images/shopping-list/pin.png" alt="" width={25} height={25} className="absolute top-2.5 left-2.5 size-[25px]" />
                    {address}
                  </li>
                )}
                {mobile && (
                  <li className={row}>
                    <Image src="/images/shopping-list/phone-call.png" alt="" width={25} height={25} className="absolute top-2.5 left-2.5 size-[25px]" />
                    {mobile}
                  </li>
                )}
                {address && (
                  <li className={row}>
                    <button type="button" onClick={() => setMapAddress(address)} className="cursor-pointer text-[#348eee] hover:underline">
                      {t('See Store on Map')}
                    </button>
                  </li>
                )}
              </ul>
            </span>
          </span>
        )}
      </span>
      <StoreMapDrawer address={mapAddress} onClose={closeMap} />
    </div>
  );
}
