# Pantheia web: Angular → Next.js migration roadmap

**Scope:** rebuild the customer and vendor-signup frontend (Theia-Frontend-Angular) in Next.js with the same features and UI. The backend API (`https://api.pantheia.com/api/v1/`) stays as it is.
**Timeline:** Monday 2 November → Thursday 31 December 2026 (43 working days; 25 December is a holiday).

The document has two parts:

1. **How the application works**: the flows the new app must reproduce.
2. **Migration plan**: what gets built when, ending with a short test and release window.

---

# Part 1: How the application works

## 1.1 System overview

```mermaid
flowchart LR
    U[Shopper / Vendor<br/>browser] --> N[Next.js app<br/>App Router]
    N -->|REST + JWT| API[(Pantheia API<br/>api.pantheia.com/api/v1)]
    N -->|search-only key| ALG[(Algolia<br/>products_index_en / es)]
    N -->|Maps JS, Geocoder, Places| GM[(Google Maps)]
    N -->|Stripe.js, publishable key| ST[(Stripe)]
    N -->|images| STO[(api.pantheia.com/storage)]
```

| Piece | Role |
|---|---|
| Next.js (App Router, React, TypeScript) | Pages, routing, route protection, server-rendered first paint, SEO metadata |
| Pantheia API | All business data: users, catalog, cart, orders, lists, vendors |
| Algolia | Product search and search filters |
| Google Maps | Delivery location picker, address autocomplete, store maps |
| Stripe | Saving cards, paying for orders, 3-D Secure checks |
| Storage | Product, category, review and profile images |

## 1.2 Tech stack

### Core

| Area | Technology | What we use it for | Replaces (Angular) |
|---|---|---|---|
| Framework | **Next.js 16** (App Router, Turbopack) | Routing, layouts, server-rendered first paint, SEO metadata, image optimisation, edge route protection (`proxy.ts`) | Angular 1x + Angular Router + guards |
| UI library | **React 19** | Components | Angular components |
| Language | **TypeScript** (strict) | Type safety across API types, forms and components | TypeScript (loose) |
| Styling | **Tailwind CSS 4** (design tokens in `globals.css`), `clsx` + `tailwind-merge` | All styling, responsive layouts, theme colours | Bootstrap + SCSS + Angular Material |
| Icons | **lucide-react** | UI icons | Font Awesome + image icons |

### Data and state

| Area | Technology | What we use it for | Replaces (Angular) |
|---|---|---|---|
| HTTP | **axios** (one client with interceptors) | API calls; adds `language_code`, `country-id` and the token; turns `status:false` into errors; signs the user out on 401 | `HttpClient` + interceptor + `RequestService` |
| Server data | **TanStack Query 5** | Fetching, caching, loading/error states, refetch after changes (cart, lists, orders) | RxJS `BehaviorSubject` services + manual refresh |
| Client state | **Zustand 5** | Small shared state: saved location, recurring-purchase choices | RxJS subjects in services |
| Forms | **React Hook Form** + **Zod 4** (`@hookform/resolvers`) | All forms and validation messages (auth, address, card billing, profile, vendor steps) | Reactive Forms + custom validators |

### Security and session

| Area | Technology | What we use it for | Replaces (Angular) |
|---|---|---|---|
| Session | **js-cookie** and **jose** | Token and name cookies; reading the JWT expiry and user id (no secrets in the browser) | `ngx-cookie-service` + `@auth0/angular-jwt` |
| Encoding | **crypto-js** | AES tokens compatible with the Angular app (reset and verify links) | `crypto-ts` |
| Safety | **DOMPurify** | Sanitising vendor-written HTML (descriptions, specifications) | Angular's built-in sanitiser |

### UI behaviour and language

| Area | Technology | What we use it for | Replaces (Angular) |
|---|---|---|---|
| Dialogs and toasts | Native `<dialog>` + **SweetAlert2** | Modals, drawers, confirmations and toasts | MatDialog + MatSnackBar + SweetAlert2 |
| Languages | Own i18n provider with JSON messages (en, es) | All text; server helper for metadata | `@ngx-translate` (same JSON files reused) |

### External services

| Area | Technology | What we use it for | Replaces (Angular) |
|---|---|---|---|
| Maps | **@vis.gl/react-google-maps** (Maps JS, Geocoder, Places) | Location picker, address autocomplete and pin, store maps | `@agm/core` |
| Search | **Algolia REST API** (search-only key, no SDK) | Product search, filters and counts | `angular-instantsearch` |

### Tooling

| Area | Technology | What we use it for | Replaces (Angular) |
|---|---|---|---|
| Code quality | **ESLint 9** (`eslint-config-next`, React Compiler rules) | Lint on every phase | TSLint/ESLint |
| Dev tools | TanStack Query Devtools | Inspecting cached API data in development | — |

### To add in later phases

| Phase | Technology | What we use it for |
|---|---|---|
| 7 Checkout, 8 Account | **@stripe/stripe-js** + **@stripe/react-stripe-js** | Card Elements, SetupIntent (save card), 3-D Secure (`handleCardAction`) |
| 9 Orders | **qrcode** | Self-pickup QR pass (show and save as PNG) |
| 10 Shopping lists | **@dnd-kit** | Drag-and-drop reordering of list items |
| 11 Vendor | Presigned uploads through the API (no AWS SDK in the browser) | Vendor documents |
| 12–13 Release | **Playwright** (+ `@next/playwright`) | End-to-end tests for the critical paths |
| 12–13 Release | Error monitoring (e.g. Sentry) and analytics | Production errors and traffic |

### Hosting and environments

| Item | Plan |
|---|---|
| Runtime | Node.js 20+ (`next build` / `next start`), or Vercel |
| Environments | Local → Staging → Production; each has its own `.env` (API URL, storage URL, Maps key, Algolia app id and search key, Stripe publishable key) |
| Secrets | None in the frontend. Only public keys are used; anything secret stays on the backend |

## 1.3 Rules that apply to every request

- **Language:** English or Spanish. The choice is kept in a cookie, and every API call carries `language_code`.
- **Country:** every API call sends a `country-id` header (1 = India, 2 = Panama and everyone else), taken from the shopper's saved location. Category ids differ per country.
- **Location:** the latitude and longitude of the saved location filter which products and stores are shown. A first visit defaults to Panama City.
- **Session:** the login token (JWT) and the display name are kept in cookies. The token is sent as `Authorization: Bearer …`. A 401 response signs the user out.
- **API replies:** the envelope is `{ status, message, … }`. Most failures come back as HTTP 200 with `status: false`.
- **Guest cart:** a guest gets a random cart id (`unique_id`). It is sent at login so the backend merges the guest cart into the user's cart.

## 1.4 Site map

```mermaid
flowchart TB
    subgraph Public
      H[/ Home/]
      C[/category/:slug/]
      B[/category/browse/:slug?key=/]
      S[/search?query=/]
      SMO[/see-more-options/:id/]
      P[/product/:slug/]
      VC[/viewcart/]
      PP[/privacy-policy · /terms-use/]
      V[/vendor-signup …/]
    end
    subgraph Guest only
      L[/login/]
      SU[/sign-up/]
      FP[/forgot-password/]
      RP[/reset-password/:token/]
      VE[/verify-email/:token/]
    end
    subgraph Signed-in only
      CO[/checkout/address · /checkout/payment/]
      MA[/myaccount/* profile · addresses · cards · followed stores/]
      O[/order/* history · detail · reorder · recurring/]
      R[/review/write-review/]
      SL[/shopping-list · /shopping-list/:id/]
      SSL[/shared-shopping-list/:id/:name/]
      ST2[/settings/* · /cms/*/]
    end
```

Every page is wrapped in the same layout: the header (search, location, language, notifications, account, cart), the category bar, the footer and a back-to-top button. The authentication pages use a minimal centred layout.

## 1.5 Main shopper journey

```mermaid
flowchart LR
    A[Land on home] --> B[Set location]
    B --> C{Find product}
    C -->|browse| D[Category / See More]
    C -->|search| E[Algolia search + filters]
    D --> F[Product page]
    E --> F
    F -->|choose options, qty,<br/>one-time or recurring| G[Add to cart]
    F -->|Buy Now| K
    G --> H[Cart]
    H --> I{Signed in?}
    I -->|no| J[Login · guest cart merged]
    I -->|yes| K[Checkout]
    J --> K
    K --> K1[Delivery type:<br/>regular · express · self-pickup]
    K1 --> K2[Address or pickup details]
    K2 --> K3[Payment preview]
    K3 --> K4[Pay with saved or new card<br/>Stripe + 3-D Secure]
    K4 --> M[Order placed → Order history]
```

## 1.6 Flows by area

### Authentication
- **Login:** email and password, plus the guest cart id. The token is saved in a cookie and the user returns to `returnUrl`.
- **Sign up:** form, then an email OTP (`verify-email/:token`), then the account is active.
- **Forgot password:** enter email, receive an OTP, verify it, then set a new password (`reset-password/:token`).
- **Route protection:** at the edge, signed-out users are redirected from protected pages to `/login?returnUrl=…`, and signed-in users are redirected away from the login and sign-up pages.

### Layout shell
- **Header search:** a category select plus a keyword box, leading to `/search`.
- **Location popup:** Google Map with a place search and "use my location". Saving a location changes the country and the products shown everywhere.
- **Other header items:** the notification bell (grouped Today / Earlier), the account drawer, the cart count and the language switch.
- **Left sidebar:** the full category tree with drill-down.
- **Footer:** links, CMS pages and social links.

### Home
- Banner carousel.
- Product rows: New Releases, Most Viewed, Recommended, Best Sellers and Top Rated, each with a "See More" link.
- Newsletter box.

### Catalog and search
- **Category page:**
  - breadcrumb, subcategory tiles;
  - filters: price, rating, discount and store;
  - sort, pagination, and the rows Recommended, Best Sellers, Best Price and Top Rated.
- **See More:** a full, paged list for one row.
- **Search:** Algolia with filters for keyword, category, brand, store, price and rating, plus pagination.
- **See More Options:** products similar to one product, filtered by colour or style.

### Product page
- **Gallery:** zoom, full-screen viewer and thumbnails.
- **Options:** colour, size and so on lead to the variant's price, stock and images.
- **Pricing and stock:** discounts and stock messages, plus minimum and maximum quantity.
- **Buy box:** Add to Cart, Buy Now and Add to Lists, with a choice between one-time purchase and **recurring purchase** (subscribe & save: first-order and repeat discounts, plus a delivery frequency).
- **Vendor box:** follow/unfollow, store map and opening hours.
- **Reviews:** star breakdown with filtering, and feature ratings.

### Cart
- **Items:**
  - item list with quantity limits, remove, and "include in checkout";
  - Save for Later and Move to Cart;
  - per-item recurring purchase upgrade.
- **Order summary:** subtotal, delivery, discounts, taxes and estimated total.
- **Theians:** loyalty points can be applied.
- **Below the cart:** Saved for Later, Items in Your Lists, and Customers Also Viewed.

### Checkout
- **Steps:** Delivery, then Address (skipped for self-pickup), then Payment.
- **Self-pickup:** receiver, ID, email, phone, date and time window.
- **Addresses:** add or edit with Google autocomplete and a map pin, plus Panama provinces, districts and townships and a weekly availability schedule.
- **Payment preview:** returns the final totals and the saved cards.
- **Payment:** saved card, or a new card through Stripe Elements; then place the order, with 3-D Secure if the bank asks for it.

### My account
- Profile, with a re-check by OTP when the email or phone changes.
- Change password.
- Addresses.
- Saved cards (Stripe SetupIntent).
- Followed stores.

### Orders and reviews
- **Order tabs:** all, reorders, open, closed, cancelled and recurring.
- **Order actions:** order search, order detail, invoice PDF, cancel and reorder.
- **Self-pickup:** OTP and QR pass.
- **Recurring orders:** skip next, cancel, and edit plan, quantity, delivery and card.
- **Write a review:** rating, photos, feature ratings, and sign as name or anonymous.

### Shopping lists
- **Lists:** create, rename, delete and set a primary list.
- **Items:** add by text or image search, comment / priority / need / have, drag to reorder, and sort.
- **Sharing:** print, share links, and a shared-list view.
- **Checkout:** the selected items go to checkout.

### Settings and CMS
- Language and notification preferences.
- CMS pages: privacy policy, terms of use and about.

### Vendor sign-up
- Panama and India multi-step forms: account, business, legal name, tax, bank, verification documents and subscription plan.
- Progress can be saved and resumed, and documents are uploaded.

## 1.7 Target code structure

```
src/
  app/                    routes only (thin pages, metadata, Suspense)
    (auth)/               login, sign-up, forgot/reset password, verify email
    (shop)/               everything with header + footer
  features/<area>/        api.ts · hooks.ts · types · components/ · views/
                          auth, catalog, search, product, cart, checkout,
                          account, orders, reviews, shopping-lists, vendor …
  components/ui/          design-system pieces (button, dialog, inputs, stars …)
  components/layout/      header, footer, sidebars
  lib/                    API client, cookies, crypto, formatting, notifications
  config/                 env, routes, storage keys
  i18n/                   en/es messages, provider, server helpers
  proxy.ts                route protection
```

Rules for this structure:

- Each feature owns its API calls, types and screens, and pages stay thin.
- All URLs come from `config/routes.ts`, and all API paths from `lib/api/endpoints.ts`.
- Server state is held in TanStack Query. Small client state goes in Zustand (location, recurring choices).
- Forms use React Hook Form with Zod validation.
- No secret keys go in the frontend. Only public keys (Algolia search-only, Stripe publishable, Maps) are allowed.

---

# Part 2: Migration plan (2 Nov – 31 Dec 2026)

## 2.1 Approach

- **Order of work:** build feature by feature in the order a shopper uses the site. Each phase ships behind the same API, so the Angular app keeps running until go-live.
- **Done means:** every phase ends with the screens working against the real API, in English and Spanish, on desktop and mobile, with lint, type check and build passing.
- **Developer testing:** done inside every phase (about 10–15% of each phase), not saved for the end. The final test window is therefore short: 3 days for QA, fixes and sign-off.
- **Demos:** a short demo to the team every Friday, plus a phase review where marked.

## 2.2 Timeline at a glance

```mermaid
gantt
    title Pantheia Next.js migration
    dateFormat  YYYY-MM-DD
    excludes    weekends 2026-12-25
    section Build
    1 Foundation & authentication     :p1, 2026-11-02, 5d
    2 Layout shell                    :p2, after p1, 3d
    3 Home page                       :p3, after p2, 2d
    4 Catalog & search                :p4, after p3, 4d
    5 Product detail                  :p5, after p4, 3d
    6 Cart                            :p6, after p5, 3d
    7 Checkout & payments             :p7, after p6, 5d
    8 My account                      :p8, after p7, 3d
    9 Orders & reviews                :p9, after p8, 4d
    10 Shopping lists, settings & CMS :p10, after p9, 3d
    11 Vendor sign-up                 :p11, after p10, 4d
    section Release
    12 Hardening (SEO, perf, a11y)    :p12, 2026-12-28, 1d
    13 QA, fixes & UAT                :p13, after p12, 2d
    Go-live                           :milestone, 2026-12-31, 0d
```

| # | Phase | Dates | Days |
|---|---|---|---|
| 1 | Foundation & authentication | Mon 2 – Fri 6 Nov | 5 |
| 2 | Layout shell | Mon 9 – Wed 11 Nov | 3 |
| 3 | Home page | Thu 12 – Fri 13 Nov | 2 |
| 4 | Catalog & search | Mon 16 – Thu 19 Nov | 4 |
| 5 | Product detail | Fri 20 – Tue 24 Nov | 3 |
| 6 | Cart | Wed 25 – Fri 27 Nov | 3 |
| 7 | Checkout & payments | Mon 30 Nov – Fri 4 Dec | 5 |
| 8 | My account | Mon 7 – Wed 9 Dec | 3 |
| 9 | Orders & reviews | Thu 10 – Tue 15 Dec | 4 |
| 10 | Shopping lists, settings & CMS | Wed 16 – Fri 18 Dec | 3 |
| 11 | Vendor sign-up (Panama + India) | Mon 21 – Thu 24 Dec | 4 |
| — | Holiday | Fri 25 Dec | — |
| 12 | Hardening | Mon 28 Dec | 1 |
| 13 | QA, fixes & UAT | Tue 29 – Wed 30 Dec | 2 |
| 🚀 | Go-live and buffer | Thu 31 Dec | 1 |

**Split:** 38 days of building (88%), 1 day of hardening, 2 days of testing, and 1 day of release and buffer.

## 2.3 Phase details

### Phase 1: Foundation & authentication (2–6 Nov)
- **Set up:** Next.js project, TypeScript strict, Tailwind design tokens, ESLint, folder structure.
- **Plumbing:**
  - Config: environment config, routes and API path registry.
  - API client: `language_code`, `country-id`, bearer token, `status:false` → error, 401 → sign out.
  - Storage and encoding: cookie helpers, the encryption helper that is compatible with Angular's tokens, and JWT reading.
  - Session: session provider, plus server-side session reading for the first paint.
  - Languages: English/Spanish provider, with the Angular translation files carried over.
  - Location: location store, plus the guest cart id and cart count.
- **Route protection:** at the edge, with a safe `returnUrl`.
- **UI kit:** button, inputs, password, phone, OTP, checkbox, alert, dialog, drawer, spinner, toasts and confirms.
- **Screens:** login, sign-up, verify email (OTP), forgot password (OTP), reset password, 404.
- **Done when:** a user can sign up, verify, log in and log out; a guest cart merges at login; protected URLs redirect to login.

### Phase 2: Layout shell (9–11 Nov)
- Header: category search box, location, language, notifications, account drawer, cart badge.
- Location popup: Google Map, place search, "use my location", save. Saving refreshes all data.
- Left category sidebar with drill-down, top category bar, footer with CMS links, back-to-top.
- Mobile layouts for all of the above.
- **Done when:** the layout matches Angular on desktop and mobile, and switching language or location updates the page.

### Phase 3: Home page (12–13 Nov)
- **Page:** banner carousel, five product rows from `home`, and the newsletter section.
- **Shared product card:** image, rating, price and discount, and the heart button.
- **"Save to list" dialog:** choose, create and delete lists.
- **Done when:** the home page loads the real products for the saved location, and a signed-in user can add a product to a list.

### Phase 4: Catalog & search (16–19 Nov)
- **Category page:**
  - breadcrumb, subcategories;
  - filters: price, rating, discount and store;
  - sort, pagination, and the rows Recommended, Best Sellers, Best Price and Top Rated.
- **"See More" lists:** one row, fully paged.
- **Search (Algolia):**
  - keyword search, and the header category select;
  - filters: category, brand, store, price and rating;
  - correct counts when several filters are combined, and pagination.
- **"See More Options":** colour/style filters and sort.
- Filters live in the URL, so links can be shared and the Back button works.
- **Done when:** every listing matches the API or Algolia results, with filters, sort and paging working.

### Phase 5: Product detail (20–24 Nov)
- **Gallery:** hover zoom, full-screen viewer and thumbnails.
- **Variant selection** through `get_variant_by_product`.
- **Buy box:**
  - price, discount and stock rules, and quantity limits;
  - Add to Cart, Buy Now and Add to Lists;
  - recurring purchase offers (first-order and repeat discount, frequency), remembered for the cart.
- **Vendor and reviews:**
  - vendor follow/unfollow, store map, opening hours;
  - reviews with a star filter, feature ratings, "Customers Also Bought".
- **SEO:** title, description and share image per product.
- **Done when:** a guest and a signed-in user can configure a product and add it to the cart, including as a recurring purchase.

### Phase 6: Cart (25–27 Nov)
- **Items:**
  - quantity, remove, and "include in checkout";
  - Save for Later and Move to Cart;
  - corrupted-item handling.
- **Totals:**
  - order summary from the API: subtotal, delivery, discounts, taxes and total;
  - Theians slider and input.
- **Recurring and lower sections:**
  - per-item recurring upgrade and a recurring summary;
  - Saved for Later, Items in Your Lists, Customers Also Viewed.
- **Done when:** totals match the API after every change, and the cart works for a guest and after login.

### Phase 7: Checkout & payments (30 Nov – 4 Dec)
- **Steps:** Delivery (regular, express, self-pickup), then Address, then Payment, as an accordion.
- **Self-pickup form:** Panama 8-digit phone rule; date and time window.
- **Address form (shared with My Account):**
  - Google autocomplete and map pin;
  - country, state, district, township (Panama) or city (India);
  - weekly availability schedule.
- **Payment:**
  - payment preview;
  - saved cards: default, edit expiry or billing, remove;
  - new card with Stripe Elements;
  - place order, with 3-D Secure handling; Buy Now flow.
- **Done when:** a test order is placed end to end with a saved card, a new card and a 3-D Secure test card, for both delivery and pickup.

### Phase 8: My account (7–9 Dec)
- **Profile:**
  - profile view and edit, with photo upload;
  - email or phone change re-checked by OTP;
  - change password.
- **Addresses:** list, add, edit, delete, set as default (reusing the Phase 7 form).
- **Saved cards:** list, add (SetupIntent), set as default, remove. Followed stores.
- **Done when:** every account change persists and is reflected in checkout.

### Phase 9: Orders & reviews (10–15 Dec)
- **Order history:**
  - tabs: all, reorders, open, closed, cancelled, recurring;
  - search, period filter, paging;
  - grouped orders and the price summary.
- **Order detail:** items, payment, delivery or pickup, store, recurring plan, invoice download.
- **Order actions:** cancel (with confirmation), reorder to cart, pickup OTP and QR pass (show, copy, save).
- **Recurring orders:** savings overview, skip next, cancel, and edit (plan, quantity, delivery, card).
- **Write a review:** rating, photos, feature ratings, title and text, sign as name or anonymous.
- **Done when:** every tab shows the correct orders, and the cancel, reorder, skip and review actions work.

### Phase 10: Shopping lists, settings & CMS (16–18 Dec)
- **List pages:** create, rename, delete and set primary; search and sort lists.
- **Inside a list:**
  - add items by text search or **image search**;
  - comment / priority / need / have, drag to reorder, sort, select;
  - add the selected items to the cart and go to checkout.
- **Sharing:** print view, share sheet, shared-list page.
- **Settings and CMS:** language, notification preferences, privacy policy, terms of use, CMS pages.
- **Done when:** a list can be built, shared, printed and checked out.

### Phase 11: Vendor sign-up (21–24 Dec)
- **Panama flow:** account, business details, legal name check, tax, bank, verification documents, subscription plan.
- **India flow:** the same structure, with India-specific tax and business fields.
- **Saving and uploads:**
  - save and resume progress;
  - document upload and delete; files go through the API or presigned URLs, never with AWS keys in the browser.
- **Done when:** a test vendor completes both flows and the data appears in the admin panel.

### Phase 12: Hardening (28 Dec)
- **SEO:** metadata on every public page, Open Graph, sitemap and robots.
- **Resilience:** error boundaries and friendly error pages.
- **Performance:** Lighthouse pass (images, bundle size).
- **Accessibility:** keyboard navigation, labels, contrast.
- **Release setup:** analytics hook-up, production environment variables, deployment pipeline.

### Phase 13: QA, fixes & UAT (29–30 Dec)
- **29 Dec, QA:** regression run of the critical paths below on Chrome, Safari and mobile, in English and Spanish.
- **30 Dec, fixes and UAT:** morning bug fixes; afternoon user-acceptance sign-off by the business.
- **Critical paths:**
  1. Sign up, then verify, then log in, then reset password.
  2. Set location, then browse or search, then open a product, then add to cart (as a guest), then log in (cart merge).
  3. Checkout: delivery or pickup, saved and new card, 3-D Secure, then the order appears in history.
  4. Recurring purchase from product to order, then skip and cancel.
  5. Shopping list: create, add, share, then checkout.
  6. Account: edit profile with OTP, addresses, cards.
  7. Vendor sign-up: Panama and India.

### Go-live (31 Dec)
- Deploy to production and switch DNS/traffic. Keep Angular on standby for rollback.
- Monitor errors and orders through the day. The rest of the day is buffer.

## 2.4 Milestones

| Date | Milestone |
|---|---|
| Fri 6 Nov | Login and sign-up working on the new stack |
| Fri 13 Nov | Home page with the full layout live on staging |
| Tue 24 Nov | Browse, search and product pages complete |
| Fri 4 Dec | **First real order placed through the new checkout** |
| Tue 15 Dec | All shopper-side features complete |
| Thu 24 Dec | Vendor sign-up complete, **feature freeze** |
| Wed 30 Dec | QA passed, UAT signed off |
| Thu 31 Dec | **Go-live** |

## 2.5 Dependencies and decisions needed early

| Needed by | Item | Owner |
|---|---|---|
| 2 Nov | Staging environment and domain, API access, test accounts (customer and vendor) | DevOps / Backend |
| 2 Nov | Rotate the AWS keys exposed in the Angular environment files | DevOps |
| 9 Nov | Google Maps key with Places API (New) enabled, restricted to our domains | DevOps |
| 16 Nov | Algolia search-only key and index names for production | Backend |
| 30 Nov | Stripe test account access, plus test cards including 3-D Secure | Backend |
| 30 Nov | Backend fix: category listing returns the real `total_records` (it returns 0 today) | Backend |
| 18 Dec | CMS pages endpoint: public or signed-in only; footer and social URLs | Product |
| 21 Dec | Vendor document upload path (presigned URL or API upload) | Backend |
| 28 Dec | Newsletter endpoint and banner management (or keep them static for launch) | Product |

## 2.6 Risks and mitigation

| Risk | Impact | Mitigation |
|---|---|---|
| Checkout and payments are the most complex area (Stripe, 3-D Secure, recurring) | Slip of 1–2 days | Gets the largest slot (5 days) and its own milestone; start Stripe sandbox setup during Phase 6 |
| Short final test window | Bugs found late | Each phase is tested by the developer against the real API before closing; QA can join from the Friday demos onward |
| Backend quirks (errors returned as HTTP 200, inconsistent field names) | Unexpected UI states | Normalise every response in each feature's `api.ts`; log the quirks for the backend team |
| Holidays (24–25 Dec) | Less vendor-phase time | Vendor phase is last, and partial fixes can move into the 31 Dec buffer |
| Vendor forms are large (about 1,000 lines each in Angular) | Phase 11 overrun | Build the step framework once and reuse it for Panama and India; India reuses Panama steps where the fields match |

## 2.7 Definition of done (every phase)

- Works against the real API on staging, as a guest and signed in where relevant.
- English and Spanish text complete; no hard-coded strings.
- Desktop and mobile layouts checked; no horizontal scroll.
- Keyboard and screen-reader basics: labels, focus, dialogs.
- `lint`, `tsc` and `next build` pass, with no console errors.
- Phase notes added to `docs/MIGRATION_PLAN.md` (behaviour changes, backend issues found).
