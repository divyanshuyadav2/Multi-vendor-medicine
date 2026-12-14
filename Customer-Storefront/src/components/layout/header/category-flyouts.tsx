'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { Spinner } from '@/components/ui/spinner';
import { ROUTES } from '@/config/routes';
import type { CategoryNode } from '@/features/catalog/api';
import { titleCase } from '@/lib/format';

/** Sidebar width; each fly-out panel opens to the right of the previous one. */
const SIDEBAR_WIDTH = 320;
const PANEL_WIDTH = 300;

/**
 * Hover path through the category tree: `path[0]` is the hovered top-level
 * category (its children show in the first panel), `path[1]` the hovered
 * child, and so on. Only categories with children open a panel.
 */
export type CategoryPath = CategoryNode[];

export const extendPath = (path: CategoryPath, level: number, node: CategoryNode): CategoryPath =>
  node.sub_category?.length ? [...path.slice(0, level), node] : path.slice(0, level);

function CategoryRow({ node, active, onHover, onNavigate }: { node: CategoryNode; active: boolean; onHover: () => void; onNavigate: () => void }) {
  const hasChildren = Boolean(node.sub_category?.length);
  return (
    <Link
      href={ROUTES.category(node.slug)}
      onClick={onNavigate}
      onMouseEnter={onHover}
      onFocus={onHover}
      aria-haspopup={hasChildren || undefined}
      aria-expanded={hasChildren ? active : undefined}
      className={`flex w-full items-center gap-2 py-3 text-left text-sm tracking-[0.5px] hover:font-medium hover:text-brand-navy hover:no-underline ${active ? 'font-medium text-brand-navy' : 'text-[#393939]'}`}
    >
      <span className="min-w-0 flex-1">{titleCase(node.category_name)}</span>
      {hasChildren && <ChevronRight className="size-3.5 shrink-0" strokeWidth={2.5} aria-hidden />}
    </Link>
  );
}

/** Top-level categories inside the sidebar (Angular: LeftSidebarComponent's hover menu). */
export function CategoryFlyoutList({
  roots,
  loading,
  path,
  onPathChange,
  onNavigate,
}: {
  roots: CategoryNode[] | undefined;
  loading: boolean;
  path: CategoryPath;
  onPathChange: (path: CategoryPath) => void;
  onNavigate: () => void;
}) {
  if (loading) {
    return (
      <div className="flex justify-center py-4">
        <Spinner className="size-5 text-brand-orange" />
      </div>
    );
  }
  return (
    <ul>
      {roots?.map((node) => (
        <li key={node.id}>
          <CategoryRow node={node} active={path[0]?.id === node.id} onHover={() => onPathChange(extendPath(path, 0, node))} onNavigate={onNavigate} />
        </li>
      ))}
    </ul>
  );
}

/** One panel per hovered category, to the right of the sidebar. */
export function CategoryFlyoutPanels({
  path,
  onPathChange,
  onNavigate,
}: {
  path: CategoryPath;
  onPathChange: (path: CategoryPath) => void;
  onNavigate: () => void;
}) {
  return path.map((parent, index) => (
    <div
      key={parent.id}
      role="group"
      aria-label={titleCase(parent.category_name)}
      style={{ left: SIDEBAR_WIDTH + index * PANEL_WIDTH, width: PANEL_WIDTH }}
      className="animate-[flyout-in_0.2s_ease-out] absolute top-[83px] h-[calc(100dvh-107px)] overflow-y-auto bg-white px-6 pb-2 shadow-[0_1px_3px_0_rgb(0_0_0/7%),0_3px_13px_0_rgb(0_0_0/16%)]"
    >
      <p className="pt-4 pb-1 text-lg font-medium text-ink">{titleCase(parent.category_name)}</p>
      <ul>
        {parent.sub_category.map((node) => (
          <li key={node.id}>
            <CategoryRow
              node={node}
              active={path[index + 1]?.id === node.id}
              onHover={() => onPathChange(extendPath(path, index + 1, node))}
              onNavigate={onNavigate}
            />
          </li>
        ))}
      </ul>
    </div>
  ));
}
