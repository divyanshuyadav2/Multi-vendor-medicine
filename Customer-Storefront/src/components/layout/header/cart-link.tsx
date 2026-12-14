'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ROUTES } from '@/config/routes';
import { useCartCount } from '@/features/cart/hooks';
import { useT } from '@/i18n/i18n-provider';
import { headerActionClassName, headerIconClassName } from './header-action';

export function CartLink() {
  const t = useT();
  const { data: count = 0 } = useCartCount();

  return (
    <Link href={ROUTES.viewCart} className={headerActionClassName}>
      <span className="relative">
        <Image src="/images/icons/cart.png" alt="" width={24} height={24} className={headerIconClassName} />
        <span aria-hidden className="absolute -top-4 left-1 grid h-5 min-w-5 place-items-center rounded-2xl bg-badge px-1 text-sm leading-5 font-semibold">
          {count}
        </span>
      </span>
      <span className="sr-only">
        {t('Cart')}, {count}
      </span>
    </Link>
  );
}
