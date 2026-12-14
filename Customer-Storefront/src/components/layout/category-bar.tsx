'use client';

import Link from 'next/link';
import { ROUTES } from '@/config/routes';
import { useHeaderCategories } from '@/features/catalog/hooks';
import { useT } from '@/i18n/i18n-provider';
import { titleCase } from '@/lib/format';

/** Top-level categories under the header, desktop only (Angular: HeaderCategoriesComponent). */
export function CategoryBar() {
  const t = useT();
  const { data: categories } = useHeaderCategories();

  if (!categories?.length) return null;

  return (
    <nav aria-label={t('Categories')} className="hidden bg-category-bar min-[768px]:block">
      <ul className="flex h-[50px] items-center justify-around overflow-x-auto px-[15px]">
        {categories.map((category) => (
          <li key={category.id}>
            <Link
              href={ROUTES.category(category.slug)}
              className="block px-[9px] py-2 text-sm leading-[14px] font-medium whitespace-nowrap text-white hover:underline"
            >
              {titleCase(category.category_name)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
