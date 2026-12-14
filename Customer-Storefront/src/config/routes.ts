/**
 * Single source of truth for app URLs. Paths match the Angular app so
 * existing links (emails, bookmarks, admin panel) keep working.
 */
export const ROUTES = {
  home: '/',
  login: '/login',
  signUp: '/sign-up',
  forgotPassword: '/forgot-password',
  resetPassword: (token: string) => `/reset-password/${encodeURIComponent(token)}`,
  verifyEmail: (token: string) => `/verify-email/${encodeURIComponent(token)}`,
  viewCart: '/viewcart',
  checkout: '/checkout',
  /** Checkout starts at the address step; `productId` = "Buy Now" for one product. */
  checkoutAddress: (productId?: number) => `/checkout/address${productId ? `?product_id=${productId}` : ''}`,
  writeReview: (productId: number) => `/review/write-review?product_id=${productId}`,
  myAccount: '/myaccount',
  userProfile: '/myaccount/user-profile',
  editProfile: '/myaccount/edit-profile',
  myAddress: '/myaccount/my-address',
  addAddress: '/myaccount/add-address',
  editAddress: (id: number) => `/myaccount/edit-address/${id}`,
  paymentMethods: '/myaccount/payment-methods',
  addPaymentMethod: '/myaccount/add-payment-method',
  followedStores: '/myaccount/followed-stores',
  orders: '/order',
  ordersHistory: '/order/orders-history',
  reorder: '/order/reorder',
  openOrders: '/order/open-orders',
  closedOrders: '/order/closed-orders',
  cancelledOrders: '/order/cancelled-orders',
  /** "Recurring Orders": subscriptions (Angular path). */
  membershipOrders: '/order/membership-orders',
  /** Angular path for the "Reviewed Products" tab. */
  reviewedProducts: '/order/review',
  /** Angular: /order/orderSearch/:query */
  orderSearch: (query: string) => `/order/orderSearch/${query ? encodeURIComponent(query) : ''}`,
  /** One order; `itemId` picks which product line is selected. */
  orderDetails: (orderId: string, itemId?: number) => `/order/order-details?order_id=${encodeURIComponent(orderId)}${itemId ? `&item_id=${itemId}` : ''}`,
  shoppingList: '/shopping-list',
  shoppingListDetail: (id: number) => `/shopping-list/${id}`,
  /** Read-only view of someone's list (Angular: shared-shopping-list/:id/:name). */
  sharedShoppingList: (id: number, name: string) => `/shared-shopping-list/${id}/${encodeURIComponent(name)}`,
  settings: '/settings',
  notificationSettings: '/settings/notification',
  languageSettings: '/settings/language',
  privacyPolicy: '/privacy-policy',
  termsOfUse: '/terms-use',
  cmsPage: (page: string) => `/cms/${encodeURIComponent(page)}`,
  vendorSignUp: '/vendor-signup',
  /** Account details + marketplace choice (Angular: create-vendor-account). */
  vendorInfo: '/vendor-signup/info',
  /** Panama multi-step registration. */
  vendorCreateAccount: '/vendor-signup/create',
  /** India multi-step registration. */
  vendorIndia: '/vendor-signup/india',
  vendorSignIn: '/vendor-signup/vendor-sign-in',
  /** The Pantheia & Vendor Business Relationship Agreement (readable, printable, PDF). */
  vendorAgreement: '/vendor-signup/agreement',
  product: (slug: string) => `/product/${encodeURIComponent(slug)}`,
  /** Products similar to one product; `id` is a product id or slug. */
  seeMoreOptions: (id: string | number) => `/see-more-options/${encodeURIComponent(String(id))}`,
  /** "See More" listing for a home/category rail (Angular: /category/browse/:slug?s=&key=). */
  browse: (key: string, slug = 'any-department') => `/category/browse/${encodeURIComponent(slug)}?s=${encodeURIComponent(slug)}&key=${encodeURIComponent(key)}`,
  /** Angular: /category/:slug?s=:slug */
  category: (slug: string) => `/category/${encodeURIComponent(slug)}?s=${encodeURIComponent(slug)}`,
  search: (query: string, categoryId?: string | number) => {
    const params = new URLSearchParams({ query });
    if (categoryId !== undefined && categoryId !== '') params.set('category', String(categoryId));
    return `/search?${params}`;
  },
} as const;

/** Routes that need a signed-in user (Angular: LogedinAuthGuard). */
export const PROTECTED_ROUTE_PREFIXES = [
  '/checkout',
  '/myaccount',
  '/shared-shopping-list',
  '/shopping-list',
  '/review',
  '/settings',
  '/order',
  '/cms',
] as const;

/** Routes a signed-in user has no reason to see. */
export const GUEST_ONLY_ROUTE_PREFIXES = ['/login', '/sign-up', '/forgot-password', '/reset-password'] as const;

export function matchesRoutePrefix(pathname: string, prefixes: readonly string[]) {
  return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

/**
 * Only allow same-origin relative redirects so `?returnUrl=` can't be used
 * to bounce users to another site.
 */
export function safeReturnUrl(value: string | null | undefined, fallback: string = ROUTES.home) {
  if (!value || !value.startsWith('/') || value.startsWith('//')) {
    return fallback;
  }
  return value;
}
