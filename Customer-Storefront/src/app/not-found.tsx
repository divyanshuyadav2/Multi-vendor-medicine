'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ROUTES } from '@/config/routes';
import { useT } from '@/i18n/i18n-provider';

/** Same suggestions as Angular, pointed at real searches (Angular's links went to pages that don't exist). */
const POPULAR_SEARCHES = ['Nike Shoes', 'Woodland Shoes', 'Adidas Shoes', 'Titan Watches', 'Fila Shoes', 'Puma Shoes', 'Fastrack Watches'];

/** Angular: PageNotFoundComponent. A client component so it follows the chosen language. */
export default function NotFound() {
  const t = useT();
  return (
    <main className="mx-auto max-w-[1140px] px-[15px] pt-20 pb-[140px] text-center">
      <Image src="/images/not-found.png" alt="" width={200} height={54} loading="eager" className="mx-auto my-[30px] block" />
      <h1 className="mt-5 mb-2.5 pb-[15px] text-[32px] leading-[22px] font-normal text-[#282c3f]">{t("We couldn't find any matches!")}</h1>
      <p className="mt-2.5 mb-[25px] pb-[15px] text-sm leading-[22px] text-[#94969f]">{t('Please check the spelling or try searching something else')}</p>

      <form action="/search" method="get" role="search" className="mt-[30px] inline-flex w-full max-w-[700px]">
        <label htmlFor="not-found-search" className="sr-only">
          {t('Search products')}
        </label>
        <input
          id="not-found-search"
          name="query"
          placeholder={t('Shoes, T-shirts, Tops etc.')}
          className="h-[42px] min-w-0 flex-1 border border-[#ccc] bg-white px-[5px] py-2.5 text-sm text-black focus:outline-none"
        />
        <button type="submit" className="h-[43px] cursor-pointer border border-l-0 border-[#ccc] bg-transparent px-5 text-base font-medium text-[#3466e8]">
          {t('SEARCH')}
        </button>
      </form>

      <p className="mx-2.5 my-5 text-[15px] text-[#696b79]">
        <span>{t('Popular searches:')} </span>
        {POPULAR_SEARCHES.map((term, i) => (
          <Link key={term} href={ROUTES.search(term)} className="text-[13px] text-[#94969f] hover:underline">
            {term}
            {i < POPULAR_SEARCHES.length - 1 && ','}
          </Link>
        ))}
      </p>
    </main>
  );
}
