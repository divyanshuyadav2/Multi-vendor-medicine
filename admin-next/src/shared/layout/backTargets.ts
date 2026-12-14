export interface BreadcrumbItem {
  label: string;
  /** Where the crumb links. Preferred. Without it, the Angular label mapping below is used for the back button. */
  href?: string;
  active?: boolean;
}

/**
 * Angular `BackButtonComponent` chose its destination by switching on the previous breadcrumb's label.
 * Kept so pages ported with their original labels still go to the same list. New pages should pass `href`.
 */
export const LEGACY_BACK_TARGETS: Readonly<Record<string, string>> = {
  "role management": "/role-management/role-list",
  "mail management": "/custom-mail/custom-mail",
  product: "/product/product-list",
  attribute: "/attribute/attribute-list",
  "store management": "/store/store-list",
  "staff member": "/staff-member/staff-member-list",
  "category management": "/category/category-list",
  "recurring purchase": "/recurring-purchases/recurring-purchase-list",
  "sub-admin": "/subadmin/subadmin-list",
  "add payment method": "/payment-methods/savecards",
  "subscription plan": "/subscription/active",
};

/** The page "Back" should go to: the parent breadcrumb (second to last). Undefined means "browser history back". */
export function resolveBackHref(breadcrumbs: readonly BreadcrumbItem[] = []): string | undefined {
  const parent = breadcrumbs.length > 1 ? breadcrumbs[breadcrumbs.length - 2] : undefined;
  return parent ? (parent.href ?? LEGACY_BACK_TARGETS[parent.label.toLowerCase()]) : undefined;
}
