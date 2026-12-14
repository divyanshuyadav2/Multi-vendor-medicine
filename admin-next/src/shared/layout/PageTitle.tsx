"use client";

import Link from "next/link";
import { useT } from "@/core/i18n";
import { BackButton } from "./BackButton";
import { resolveBackHref, type BreadcrumbItem } from "./backTargets";

/** Port of `app-page-title` (121 templates): back button, page heading and breadcrumb trail. */
export function PageTitle({
  title,
  breadcrumbs = [],
  hideBack,
}: {
  title: string;
  breadcrumbs?: BreadcrumbItem[];
  hideBack?: boolean;
}) {
  const t = useT();
  return (
    <div className="mb-4">
      {!hideBack && <BackButton href={resolveBackHref(breadcrumbs)} />}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-lg">{t(title)}</h1>
        {breadcrumbs.length > 0 && (
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-2 text-sm text-muted">
              {breadcrumbs.map((item, i) => (
                <li key={`${item.label}-${i}`} className="flex items-center gap-2">
                  {i > 0 && <span aria-hidden>/</span>}
                  {item.href && !item.active ? (
                    <Link href={item.href} className="hover:text-primary">
                      {t(item.label)}
                    </Link>
                  ) : (
                    <span
                      aria-current={item.active ? "page" : undefined}
                      className={item.active ? "text-heading" : undefined}
                    >
                      {t(item.label)}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}
      </div>
    </div>
  );
}
