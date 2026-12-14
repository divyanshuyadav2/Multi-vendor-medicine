# Angular → Next.js migration plan

Source: `Theia-Frontend-Angular` (~670 files). Each phase ships working,
testable screens; the Angular app stays the reference until a phase is
signed off.

| #  | Phase | Angular source | Status |
| -- | ----- | -------------- | ------ |
| 1  | **Foundation + Authentication**: project structure, API client (interceptor), cookies/session, route guard, i18n en/es, location store, cart count, UI kit; login, sign-up, forgot password (OTP), reset password, verify email (OTP), 404 | `services/{auth,http,interceptors,cookie,crypto,location}`, `common-components/{sign-in,sign-up,forgot-password,reset-password,verify-email,page-not-found}` | ✅ Done |
| 2  | **Layout shell**: full header (search box, account menu, cart, language switcher, notifications), left category sidebar + sub-menu, location popup (Google Maps), footer, tap-to-top | `components/layout/{new-header,header/header-categories,footer}`, `shared-component/{header-search-input,tap-to-top}` | ✅ Done |
| 3  | **Home page**: banners, product rails, limited-time deals, newsletter, shared product card/sliders | `pages/home/*`, `shared-component/{product-list/single-product,shopping-list-pop-up}` | ✅ Done |
| 4  | **Catalog & search**: category/browse, Algolia search + filters (price, rating, discount), see-more-options, image search | `pages/{category,search,see-more-options}`, `shared-component/{filter,algolia-search-input,no-result-found}` | ✅ Done (image search moves to Phase 10, where it lives) |
| 5  | **Product detail**: gallery, variants, reviews, add to cart / shopping list | `pages/product`, `shared-component/{product-image-slider,shopping-list-pop-up}` | ✅ Done |
| 6  | **Cart**: item list, quantities, promo codes, recurring promos, other products | `pages/cart/*`, `services/cart` | ✅ Done |
| 7  | **Checkout**: addresses + map pin, self pickup, delivery, Stripe payment methods, payment preview, place order | `pages/checkout/*`, `services/{checkout,pinLocation}` | ✅ Done |
| 8  | **My account**: profile (+ OTP re-verify), change password, addresses, payment methods, followed stores | `pages/myaccount/*` | ✅ Done |
| 9  | **Orders & reviews**: history tabs (open/closed/cancelled/membership), search, detail + timeline, invoice PDF, cancel, reorder, recurring skip/cancel, product & seller reviews | `pages/{orders,review}/*` | 🟡 In progress (write review done) |
| 10 | **Shopping lists**: lists, wishlist items, comments/priority, print, store map, shared list | `pages/{shopping-list,shared-shopping-list}/*`, `services/print` | |
| 11 | **Settings & CMS**: language, notifications, about us, privacy policy, terms of use | `pages/{settings,cms-pages,privacy-policy,term-use}` | |
| 12 | **Vendor sign-up**: Panama + India multi-step forms, save-for-later, document upload | `common-components/vendor-signup*`, `services/vendor-*`, `services/s3bucket` | ✅ Done |
| 13 | **Hardening**: SEO metadata/OG, image optimisation, analytics, error boundaries, tests, deployment | n/a | |

## Behaviour changes in Phase 1 (intentional)

- **Route guard runs on the server** (`src/proxy.ts`), so protected pages
  never flash before redirecting. Signed-in users are redirected away from
  `/login`, `/sign-up`, `/forgot-password` and `/reset-password`.
- **`returnUrl` is restricted to same-site paths** (open-redirect fix).
  Angular's "came from /viewcart → go to /checkout" rule becomes: the cart
  links to `/login?returnUrl=/checkout` (wire up in Phase 6).
- **"Keep me signed in" now works.** Unchecked = session cookie.
- **Logout always clears the local session**, even if the API call fails.
- **A 401 from the API signs the user out** (Angular kept the dead token).
- **Email validation accepts any valid TLD** (`.info`, `.store`, ...); Angular's
  regex rejected TLDs longer than 3 letters.
- **Phone number accepts 6–15 digits** (Angular capped at 8, which blocked
  Indian numbers).
- **Reset password errors show as errors** (Angular showed them as "Success").
- **Forgot password** gained "Resend OTP" and "Use a different email".
- **Invalid `/verify-email` or `/reset-password` links** show an explanation
  instead of silently navigating back.

## Phase 2 notes

Not migrated (dead code in Angular, unreachable since the old header was
commented out): `layout/header/*` except `header-categories`,
`toggle-categories`, `overlay`, `sub-menu-category`, `layout/location-popup`
(duplicate of `new-header/location-popup`), `layout/about-us`.

Behaviour changes (intentional):

- **Sidebar categories are links now.** Angular's category fly-outs only
  opened on hover and never navigated. The new drill-down works on touch
  screens, with the keyboard and at any depth, and links to `/category/:slug?s=:slug`.
- **The search category select is sent to the search page** (`?category=`);
  Angular ignored it. Empty searches are no longer submitted.
- **Changing language no longer reloads the page**; data refetches in place.
- **Saving a location refetches all data**, since the API's `country-id`
  header (India = 1, else 2) depends on it.
- **The header no longer requests `my_profile` / `get-notifications` for
  signed-out visitors** (Angular called them and got errors).
- Header sticks to the top with CSS instead of a scroll listener.
- Links with no destination in Angular (`javascript:;`) render as plain text in
  the footer and are left out of the menus (Help, Customer Service). Add an
  `href` in `components/layout/footer/footer-links.ts` to make them live.
- The location search uses the legacy `AutocompleteService`: **Places API
  (New) is not enabled** on the Google Cloud project. Enable it and switch to
  `AutocompleteSuggestion` before Google retires the legacy API.

## Phase 3 notes

- **Reusable pieces built for later phases:** `ProductCard` + `ProductGrid`
  (`features/products`), and the "Choose Your List" dialog with create/delete
  list (`features/shopping-lists`), used by every product listing.
- Home rails load client-side because they depend on the visitor's saved
  location (localStorage). Skeleton cards replace the full-page spinner.
- **"See More" now sends each rail's own key** (`new_releases`, `most_viewed`,
  `top_sellers`, ...). Angular sent `recommended_for_you` for every rail.
  Today the API only distinguishes `most_viewed`; the rest return the default list.
- "Limited Time Deals" stays hidden (commented out in Angular, though the API returns it).
- Banners are still the 3 static images from Angular; nothing in the API serves them.
- **Newsletter:** the API has no subscribe endpoint (Angular's form did nothing).
  The form validates the email and says sign-up is coming soon.
- Product grid is 2 columns on phones (Angular: 1 large card per row).

## Phase 4 notes

- **Routes kept:** `/category/:slug`, `/category/browse/:slug?key=` ("See More"), `/search?query=&category=`, `/see-more-options/:id`. Filter URL parameters keep the Angular names (`min_price`, `averageRating`, `store_id=[3,5]`, …) so old links work.
- **Filters reset paging:** changing a filter or the sort now goes back to page 1. Angular kept the page number.
- **Category totals:** `get_product_by_category` returns `total_records: 0` alongside a full page of products. The count shown is never less than what is on screen, but page 2+ can't be discovered there until the backend fixes the total. "See More" (`see_moreproduct`) reports totals correctly.
- **Search uses Algolia directly:** no SDK, just the REST multi-query API with the public search-only key in `NEXT_PUBLIC_ALGOLIA_*`.
  - Facet counts stay correct when several filters are combined, as InstantSearch did.
  - The header's category is now applied through `hierarchicalCategories.lvl0`, so subcategories are included. Angular ignored it.
  - Category ids differ per country (Electronics is 2 in India and 8 in Panama).
- **Search URL:** `?query=…&brand=…&cat=…&store=…&min_price=…&rating=…&page=…`. InstantSearch's `products_index_en[...]` URLs are not supported.
- **Dropped:**
  - The hard-coded "Brands" box on the category pages (it always showed a fixed demo brand).
  - The client-side Brand/Store/Price filters on "See More Options": they filtered only the 10 products on the current page while showing the server total. The Color and Style filters (server-side) and the sort remain.
- **Image search** is only used in the shopping-list item picker, so it moves to Phase 10.
- **Suspense around URL data:** every page that reads `params`/`searchParams` wraps that read in its own `<Suspense>` (required for instant client navigation in Next 16). The Phase 1 token pages were fixed the same way.

## Phase 5 notes

- **Product page** (`/product/:slug`) includes:
  - gallery with hover zoom, thumbnails and a full-screen viewer;
  - variant selection, which looks up `get_variant_by_product` once every attribute has a value;
  - stock rules (5 units reserved, "Only N left" up to 10);
  - quantity limits;
  - Add to Cart, Buy Now and Add to Lists;
  - vendor follow/unfollow (optimistic), store map and opening hours;
  - reviews with a star breakdown filter;
  - "Customers Also Bought" (returned by the API but never shown in Angular).
- **Recurring purchase ("subscribe & save")**: `features/recurring` holds the offer API, discount maths and the shopper's choices.
  - Choices are kept in sessionStorage under Angular's key `pantheia_recurring_by_product`.
  - The cart and checkout phases send these choices with their requests.
- **Search-engine metadata:** title, description, keywords and the Open Graph image come from a server-side, hour-cached call. The page content itself still loads in the browser, because it depends on the shopper.
- **Vendor HTML is sanitised:** descriptions and specifications are run through DOMPurify. Angular's `innerHTML` relied on Angular's built-in sanitiser.
- **Unknown slugs** (the API returns `records: "No record found"`) show "Product not found".
- **Add to Cart** shows a confirmation and stays on the page. Angular jumped to `/viewcart`, which arrives in Phase 6; switch back then if preferred.
- **Buy Now** goes to `/checkout/address?product_id=` (Phase 7).
- **Dropped** (no handler in Angular):
  - "Cancellation Policy" (a dead link);
  - "Write a Vendor Feedback" (no action);
  - the copy-link function (no button used it).
- **Share links:** the email, Facebook, X and Pinterest links use this site's address, not the API's `app_web_url`, which points to a staging host.

## Phase 6 notes (cart)

- **Page:** `/viewcart`, open to guests (guest cart id) and to signed-in users.
- **Lines:**
  - checkbox to include the line in checkout (`update-cart-item`);
  - quantity stepper with min/max warnings (`update-cart-quantity`);
  - Save for Later (`move-to-save-for-later`) and remove (`delete-cart-item`);
  - shopping-list heart, attributes and seller;
  - broken lines show "Unavailable item" with Remove.
- **Prices:**
  - the line price is `discounted_price`, as Angular;
  - the struck-through list price uses Angular's rule, taking the product's price from the lists / customers-also-viewed data in the same response;
  - totals come from `order_detials` and are shown as sent.
- **Recurring purchase:**
  - "Upgrade to Recurring Purchase" loads the offer, picks the first plan, and stores the choice in `features/recurring/store`.
  - The choice is sent with `get-cart` (only recurring products are listed; the others are non-recurring by default).
  - The first-order discount is added to the totals when the API leaves it out, as Angular did.
  - The summary lists the recurring choices.
- **Theians:**
  - The balance comes from the cart response or, when signed in, the profile.
  - It can be spent up to the subtotal; the amount is kept in `features/cart/theians-store` (sessionStorage) for checkout.
  - The shown total is the API total minus the Theians used.
- **Rows below the cart:**
  - Save for Later (Move to Cart);
  - Items In Your Lists (Add To Cart);
  - Customers Also Viewed.
  - As in Angular, the lists heading only appears together with Customers Also Viewed.
  - Rows scroll sideways instead of using a slider.
- **Navigation:**
  - "Continue to Checkout" and the phone's sticky "CONTINUE" ask for confirmation, then go to `/checkout/address`; guests are sent to sign in first.
  - Add to Cart on the product page now goes to `/viewcart`, as Angular.
- **Dropped (Angular bugs or extra requests):**
  - the per-line `get_product_details` calls that patched store names and tax rates (the cart already sends both);
  - the extra `get-cart` call from the rows component;
  - the page reload after adding from a list.

## Phase 7 notes (checkout)

- **Pages:** `/checkout/address` and `/checkout/payment` (both render the same accordion; `/checkout` redirects to the address step). Signed-in only. `?product_id=` is "Buy Now" for one product; `delivery_option` and `address_id` are kept in the URL so a reload keeps the choice.
- **Steps:** stepper (Sign in, Delivery, Address, Payment; Address is hidden for self pickup) and an accordion with Edit/Collapse, styled as Angular. On phones the stepper wraps onto two rows like Angular instead of scrolling.
- **Delivery:** regular, express and self pickup with Angular's info tooltips. Self pickup needs the pickup form saved first (`add/self_pickup-address`; +507 needs 8 digits, other codes 6–14; date today or later).
- **Address:** new `features/address` module: list with default handling, add/edit dialog with the Google Maps pin drawer and street autocomplete, countries/states/districts. Reused by My Account.
- **Payment:** Stripe split Elements (publishable `pk_test` key from `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`; no secret key in the frontend). Saved cards (default first, set default, edit expiry/billing, remove) or a new card with "save card". `place_order` handles `requires_action` with `stripe.handleCardAction` and a second call with `payment_intent_id`. On success the recurring choices and Theians are cleared and the user goes to `/order/orders-history` (Phase 9).
- **Cart Summary** on the page uses Angular's `.cs-item` layout with quantity, Save for Later, remove and "Program Recurring Purchase".
- **Open question:** Angular never sends the Theians amount to `place_order`; we do the same. Confirm with the backend whether it should be sent.

## Phase 8 notes (my account)

- **Pages** (signed-in only, shared heading + left bar in `app/(shop)/myaccount/layout.tsx`):
  - `/myaccount/edit-profile` ("My Profile" in the left bar, as the Angular build): name, gender and photo; email; phone. Each part has its own Edit/Cancel and SAVE.
  - `/myaccount/user-profile`: the read-only profile Angular also had.
  - `/myaccount/my-address`, `/myaccount/add-address`, `/myaccount/edit-address/:id`: address grid (Add tile, orange default card, Edit | Remove | Set as Default). Add/edit open the checkout address dialog; the two extra URLs open it straight away. Angular put the whole address, encrypted, in the edit URL; we use the id.
  - `/myaccount/payment-methods`: saved cards (default badge, brand logo from Angular's sprite, Remove with confirmation, Set as default).
  - `/myaccount/add-payment-method`: SetupIntent (`payment/setup_intent`) + `stripe.confirmCardSetup` with the billing address and phone, then back to the list.
  - `/myaccount/followed-stores`: "Following", 10 per page with Load more; Following/Follow toggles `store/unfollow` / `store/follow`.
  - `/myaccount` redirects to the profile.
- **Profile changes:** a new email or phone gets an OTP first (`edit_profile` answers `change_email` / `change_mobile`); the "Enter verification code" dialog posts to `user/verify/otp` or `verify_mobile_otp`. The photo is uploaded to `store/upload-document` when chosen (5MB max) and saved with SAVE.
- **Change password:** same strength rule as sign-up; we also show the "must match" message (Angular only turned the field red).
- **Left bar:** Terms of use links to `/terms-use`; Sign Out works. Contact US and Help have no destination (Angular used `javascript:;`).
- **Shared code:** `features/payment` (saved-card helpers, API, brand logo) is now used by checkout and My Account.
- **Hydration:** the account views wait one render after hydration before showing cached data (`lib/use-hydrated.ts`), because the header may already have loaded the profile.
- **Not copied from Angular:**
  - Silently deleting "duplicate" cards (same last 4 digits) in Stripe after listing or adding cards. We only hide exact duplicates in the list.
  - Required "Apartment, Suite…" line on the billing address (now optional).
- **Changed:** the add-card terms checkbox must be ticked (Angular showed it but never checked it). Confirm with the team.

## Phase 12 notes (vendor sign-up)

- **Pages** (route group `app/(vendor)`, no shop header/footer, as Angular): `/vendor-signup` (email), `/vendor-signup/info` (account + marketplace), `/vendor-signup/create` (Panama, 5 steps), `/vendor-signup/india` (India, 5 steps), `/vendor-signup/vendor-sign-in` (empty, as Angular's template is commented out).
- **Code:** `features/vendor/shared` (step bar, fields, step buttons, document upload, instructions, map pin, hooks/API), `features/vendor/panama`, `features/vendor/india`.
- **Uploads:** server endpoints only (`vendor-document-upload`, `get-documents`, `delete-document`), sent as multipart via `api.upload`. Angular's direct AWS S3 upload (with secret keys) was dead code and was not ported. Limits: Panama 5 MB, India 10 MB, 5 files per type.
- **Not ported (unreachable in Angular):** create-account, verify-phone OTP and subscription-plan steps, the terms dialog (the PDF link is used), the document-instruction dialog, save-for-later services.
- **Angular bugs fixed, not copied:** double POST per step, two-click submit, submit disabled for new vendors until the first upload, JPEG not selectable, leading zeros lost on P.O. Box/RUC, stale district after province change; India: Previous buttons that did nothing, mailing address sharing the permanent district list, mailing details not reloading, unvalidated verification form, 8-digit limit on Indian mobile numbers, Panama/India country dropdowns showing the wrong country on resume.
- **Behaviour change:** Next moves on only after the server accepts the step; Save stays on the step. Server errors are shown as toasts (Angular showed nothing).
- **Fixed elsewhere:** the My Account profile-photo upload now sends the file (multipart).

## UI parity pass (phases 1–5)

Every screen from phases 1–5 was compared with the Angular build side by side at 1366, 768 and 390px. The comparison used screenshots plus computed styles: fonts, sizes, positions and colours.

- **Global:**
  - Roboto 300/400/500 at 14px/20px with text colour #212529, as Angular (Angular Material typography).
  - Bootstrap container widths via the `.bs-container` and `.bs-container-fluid` classes in `globals.css`.
  - Bootstrap link blue for inline links.
- **Header:**
  - Angular's own icon images (`public/images/icons`) and exact spacing.
  - Breakpoints: two rows at 480px and below; city, language, Account and Orders from 770px; category bar from 768px.
  - The header was overflowing at 600–768px and hiding the bell and cart; that is fixed.
  - Intentional difference: on phones the bell sits next to the cart. Angular drops it onto a third row over the banner.
- **Panels:**
  - Menu sidebar, account panel, location panel and language menu restyled to Angular's measurements.
  - "Customer Service" and "Help" are shown but have no destination, as in Angular.
  - The location search box sits on the map. Angular's box was inside the map element but never appeared.
- **Listings:** three card styles, as Angular:
  - `ProductCard` on the home rows;
  - `ListingCard` on category and search: borderless, stars, "Sold By";
  - `BrowseCard` on "See More": bordered, five per row.
- **Pagination:** Angular's borderless orange style.
- **Prices:** shown exactly as sent ("$375.00" from the API, "$85" from Algolia), with no thousands separator.
- **Search:** its own header-only layout (no category bar or footer), InstantSearch-style panels, 50 results per page.
- **Auth:**
  - Login and forgot password accept an email or a phone number. Angular only required a value.
  - "Keep me signed in" starts unchecked.
  - Card width is 650px (login, sign-up) or 620px (forgot, reset, verify).
- **Product page:** three-column layout with the purchase panel and the vendor box. "Customers Also Bought" was removed to match Angular.
- **Kept on purpose:**
  - An invalid email or reset link shows "link invalid". Angular shows an OTP form addressed to an empty email.
  - "See More" hides the API's odd active category for "any-department" (Angular shows "Mobile").
  - The listing stars use the real rating. Angular's were always empty because the rating was hard-coded to 0.
- **Not ported:**
  - The keyword panel in search (Algolia has no keyword facet configured).
  - The hover image slider on listing cards.

## Open items to confirm with the team

- `/verify-email` offers "Resend OTP" only for vendor sign-ups (same as
  Angular). Customers who lose the code have no way to request a new one.
- The "Help Center" text on `/verify-email` isn't a link (same as Angular).
  It needs a URL.
- `/vendor-signup/create` (the vendor OTP success target) arrives in Phase 12.
- Footer: URLs for Help Center, Contact Us, social profiles, app stores, etc.
  The "Get to Know Us" CMS links only load for signed-in users because the
  `cms` endpoint requires a token. Should it be public?
- Newsletter: is there a subscribe endpoint (or a mail provider) to connect?
- Home banners: should they come from the admin panel instead of being hard-coded?
- Header links to pages from later phases (orders, cart, categories, search,
  account) return 404 until those phases land.
- Backend: `get_product_by_category` should return the real `total_records` (it returns 0), otherwise category pagination can't go past page 1.
- Backend: `get_product_details` returns `status: true` with `records: "No record found"` for unknown products; a 404 or `status: false` would be cleaner.

## Phase 9 notes (orders & reviews)

- **Write review** (`/review/write-review?product_id=`, signed-in only): `features/review`.
  - `GET get/user_review/:id` decides the screen: the form, the "Sorry!" screen (not bought/received), or, after `POST product/review/add`, the animated thank-you card.
  - An earlier review is loaded into the form and re-sent with `review_id`. Payload keys are the same as Angular's (`title, description, rating, product_id, image, video: [], username, feature_rating, review_id`).
  - Photos/videos (max 5, 5MB each) go through `store/upload-document` (`lib/api/upload.ts`, shared with the profile picture). Video URLs now show as `<video>`; Angular showed them as broken images.
  - The sign-off avatar uses the profile photo (Angular always showed the placeholder).
- **Seller review** (`/review/write-seller-review`): Angular's page is a static mock-up with no API calls; not migrated.
