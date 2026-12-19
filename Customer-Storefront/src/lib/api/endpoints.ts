/**
 * API paths, relative to NEXT_PUBLIC_API_URL.
 *
 * Ported from the Angular `environments/api-path.ts` plus the paths that were
 * hard-coded inside components. Grouped by feature; each migration phase
 * adds its own group here instead of inlining strings in components.
 */
export const ENDPOINTS = {
  auth: {
    login: 'user_login',
    signUp: 'user_signup',
    logout: 'logout',
    forgotPassword: 'forget_password',
    verifyOtp: 'verify_otp',
    resetPassword: 'reset_password',
    /** Re-sends the email OTP (vendor flow). */
    resendEmailOtp: 'verify_email',
    sendPhoneOtp: 'send_otp',
    verifyPhoneOtp: 'verify_mobile_otp',
    changePassword: 'change_password',
    profileEditTokenStatus: 'profile-edit-status',
  },

  user: {
    profile: 'my_profile',
    /** POST first_name/last_name/gender/profile_image, or email, or calling_code+mobile. */
    editProfile: 'edit_profile',
    /** POST { email, otp, id } after edit_profile answered change_email. */
    verifyEmailChange: 'user/verify/otp',
    /** GET { page, limit, language_code } */
    followedStores: 'user/followed-stores',
  },

  notifications: {
    /** GET { limit, page, sortby } -> records + unread_count for the signed-in user. */
    list: 'notification/list',
    /** POST { notification_id } */
    markRead: 'notification/mark-read',
    /** POST {} */
    markAllRead: 'notification/mark-all-read',
    /** POST { notification_id, is_deleted: true } deletes one. */
    update: 'notification/update',
    /** POST {} -> { ticket, expires_in }: one-time ticket for the live socket. */
    socketTicket: 'notification/socket-ticket',
  },

  common: {
    countries: 'country/list-all',
    statesByCountry: 'state_by_country/list',
    /** The published pages, open to everyone (`cms` itself is the admin panel's list). */
    cms: 'cms/public',
  },

  home: {
    /** POST { lat, lng, user_id } -> product rails for the home page. */
    products: 'home',
  },

  catalog: {
    /** Top-level categories for the header bar (GET). */
    categories: 'get_category',
    parentCategories: 'category/list',
    /** Search box category select (POST). */
    dropdownCategories: 'dropdown_category',
    /** Full category tree for the left sidebar (POST). */
    sidebarCategories: 'sidebar_category',
    /** POST get_product_by_category/:slug -> listing, filters and rails. */
    categoryProducts: 'get_product_by_category/',
    /** POST see_moreproduct/slug=:slug (literally) -> one rail, paged. */
    seeMoreProduct: 'see_moreproduct/slug=',
    seeMoreOptions: 'see_more_options',
    productSearchList: 'product/search-list',
    productImageSearch: 'product/image-search',
  },

  review: {
    /** GET get/user_review/:productId -> review_status, order_detail, username, category_features, reviews */
    permission: 'get/user_review/',
    /** POST a new review, or an edit with review_id */
    add: 'product/review/add',
  },

  product: {
    /** GET get_product_details/:slug?user_id= */
    details: 'get_product_details/',
    /** POST { attribute: [{ product_id, attribute_id, attribute_value_id }] } */
    variant: 'get_variant_by_product',
    followStatus: 'store/follow-status',
    follow: 'store/follow',
    unfollow: 'store/unfollow',
  },

  cart: {
    /** POST -> add a product (or update its quantity if already in the cart). */
    save: 'save-cart',
    /** POST { lat, lng, user_id|unique_id, is_recurrence, recurrence_details } -> items, totals, rails. */
    get: 'get-cart',
    /** DELETE delete-cart-item/:cartId */
    deleteItem: 'delete-cart-item/',
    /** POST { cart_item_id, quantity, product_id } */
    updateQuantity: 'update-cart-quantity',
    /** POST { cart_item_id, checkout } -> include/exclude an item from checkout. */
    updateItem: 'update-cart-item',
    saveForLater: 'get-save-for-later',
    moveToSaveForLater: 'move-to-save-for-later',
    moveToCart: 'move-save-for-later-to-cart',
    totalCount: 'get-total-cart-count',
    info: 'get-cart',
    applyPromoCode: 'apply_promo_code',
    recurringPromos: 'recurring-promos',
    recurringPromosByProducts: 'recurring-promos/by-products',
  },

  checkout: {
    checkout: 'checkout',
    addressList: 'address/list',
    makeDefaultAddress: 'address/create/default',
    addSelfPickup: 'add/self_pickup-address',
    getSelfPickup: 'get/self_pickup-address',
    paymentPreview: 'payment_preview',
    /** POST { address_id, total_amount, is_self_pickup, payment_method, payment_intent_id, save_card, ...recurring } */
    placeOrder: 'payment/place_order',
    setupIntent: 'payment/setup_intent',
  },

  address: {
    /** GET -> records: the user's saved addresses. */
    list: 'address/list',
    create: 'address/create',
    /** POST address/update/:id */
    update: 'address/update/',
    /** DELETE address/delete/:id */
    remove: 'address/delete/',
    /** POST { address_id } */
    makeDefault: 'address/create/default',
    /** GET { type: 'default' } -> the countries we deliver to. */
    countries: 'country/list',
    /** GET { country_id } -> states with their districts. */
    states: 'state_by_country/list',
  },

  payment: {
    methods: 'get/payment_method',
    remove: 'payment_method/remove',
    makeDefault: 'make-default-payment-method',
    update: 'payment_method/update',
  },

  orders: {
    list: 'my-orders',
    membershipList: 'my-membership-orders',
    details: 'order/detail/',
    invoice: 'order/invoice/',
    cancel: 'order/cancel/',
    reorderProducts: 're-order/products',
    recurringSkipNext: 'recurring-order/skip-next',
    recurringCancel: 'recurring-order/cancel',
    /** POST { order_item_id, recurrence_id, quantity, delivery_option, address_id?, self_pickup?, payment_method_id? } */
    updateMembership: 'update-membership-subscription',
  },

  shoppingList: {
    /** GET -> the user's lists. */
    list: 'shopping/list',
    /** POST { name, is_primary } */
    create: 'shopping/list/create',
    delete: 'shopping/list/delete/',
    update: 'shopping/list/update/',
    products: 'shopping/list/product/list',
    /** POST { keyword, product_id, shopping_list_id } */
    addProduct: 'shopping/list/product/create',
    /** DELETE remove_item_from_shopping_list/:productId/:listId */
    removeProduct: 'remove_item_from_shopping_list/',
    setComment: 'shopping/list/set_comment_proirity_needs_has',
    reorder: 'shopping/list/reorder',
  },

  vendor: {
    /** POST { email } -> mail_exists 0 (new), 1 (unverified, OTP sent) or 2 (taken). */
    verifyEmail: 'verify_email',
    /** POST { email } -> the saved registration. */
    signupDetails: 'vendor-signup-details',
    indiaSaveDetails: 'vendor/india/save_user_details',
    indiaSavedDetails: 'vendor/india/user_details',
    indiaWebRegister: 'vendor-signup-india-web',
    verifyLegalName: 'vendor-legal-name/verify',
    uploadDocument: 'vendor-document-upload',
    documents: 'get-documents',
    deleteDocument: 'delete-document',
    storeUploadDocument: 'store/upload-document',
    banks: 'bank/list',
    bankAccountTypes: 'account/type/list',
  },
} as const;
