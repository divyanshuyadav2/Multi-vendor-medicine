'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Spinner } from '@/components/ui/spinner';
import { ROUTES } from '@/config/routes';
import type { CategoryNode } from '@/features/catalog/api';
import { useCategoryTree } from '@/features/catalog/hooks';
import { useT } from '@/i18n/i18n-provider';
import { titleCase } from '@/lib/format';

// Same rows as the other sidebar sections (Angular: 33px rows, 10px apart).
const rowClassName =
  'mb-2.5 flex h-[33px] w-full cursor-pointer items-center justify-between gap-2 text-left text-sm tracking-[0.5px] text-[#393939] hover:text-brand-orange';

/**
 * Drill-down category browser for the left sidebar. Works with any depth and
 * on touch screens (Angular used hover-only fly-outs, 4 levels max, and its
 * categories weren't links).
 */
export function CategoryTreeNav({ enabled, onNavigate }: { enabled: boolean; onNavigate: () => void }) {
  const t = useT();
  const { data: roots, isPending, isError } = useCategoryTree({ enabled });
  const [trail, setTrail] = useState<CategoryNode[]>([]);

  if (isPending) {
    return (
      <div className="flex justify-center py-4">
        <Spinner className="size-5 text-brand-orange" />
      </div>
    );
  }
  if (isError || !roots?.length) return null;

  const current = trail.at(-1);
  const nodes = current ? current.sub_category : roots;

  return (
    <div>
      {current && (
        <>
          <button type="button" onClick={() => setTrail(trail.slice(0, -1))} className={`${rowClassName} justify-start font-semibold`}>
            <ChevronLeft className="size-4" aria-hidden />
            {t('Back')}
          </button>
          <Link href={ROUTES.category(current.slug)} onClick={onNavigate} className={`${rowClassName} font-semibold text-brand-navy`}>
            {t('See all')} {titleCase(current.category_name)}
          </Link>
        </>
      )}
      <ul aria-label={current ? titleCase(current.category_name) : t('Categories')}>
        {nodes.map((node) => (
          <li key={node.id}>
            {node.sub_category?.length ? (
              <button type="button" onClick={() => setTrail([...trail, node])} className={rowClassName}>
                {titleCase(node.category_name)}
                <ChevronRight className="size-3.5 shrink-0" aria-hidden />
              </button>
            ) : (
              <Link href={ROUTES.category(node.slug)} onClick={onNavigate} className={rowClassName}>
                {titleCase(node.category_name)}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
