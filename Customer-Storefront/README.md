# Theia Frontend (Next.js)

Customer storefront for Pantheia, migrated from `../Theia-Frontend-Angular`
(Angular 9). Same REST API, same URLs, same look; new structure.

Migration progress and the phase plan: [docs/MIGRATION_PLAN.md](docs/MIGRATION_PLAN.md).

## Getting started

```bash
cp .env.example .env.local   # then adjust if needed
npm install
npm run dev                  # http://localhost:4200
```

| Script          | What it does                    |
| --------------- | ------------------------------- |
| `npm run dev`   | Dev server with hot reload      |
| `npm run build` | Production build (also type-checks) |
| `npm run start` | Serve the production build      |
| `npm run lint`  | ESLint                          |

## Stack

- **Next.js 16** (App Router, Cache Components, `proxy.ts` instead of middleware)
- **React 19**, **TypeScript** (strict)
- **Tailwind CSS 4**, with brand tokens in `src/app/globals.css`
- **TanStack Query** for server state, **Zustand** for small client stores
- **React Hook Form + Zod** for forms and validation
- **axios** API client, **SweetAlert2** popups (same as Angular)

## Folder structure

```
src/
├── app/                      Routes only: thin pages that render feature views
│   ├── (auth)/               Chrome-free screens: login, sign-up, forgot/reset password, verify email
│   ├── (shop)/               Storefront screens with header/footer
│   ├── layout.tsx            Root layout: providers inside one <Suspense>
│   └── not-found.tsx
├── features/<feature>/       Everything for one business area
│   ├── api.ts                API calls (typed)
│   ├── hooks.ts              TanStack Query queries/mutations
│   ├── schemas.ts            Zod form schemas
│   ├── components/           Pieces used only by this feature
│   └── views/                Full screens, rendered by app/ pages
├── components/
│   ├── ui/                   Generic building blocks (Button, Input, OtpInput, Drawer, Menu, Avatar, ...)
│   ├── form/                 Composite form controls (PhoneInput, ...)
│   ├── layout/               Storefront chrome: header/ (search, drawers, menus), footer/, category bar
│   └── providers/            App-wide React providers
├── lib/                      Framework-agnostic helpers (api client, cookies, crypto, jwt, notify)
├── config/                   env, routes, storage keys
├── i18n/                     en/es messages + provider (keys = English text, like ngx-translate)
├── data/                     Static data (calling codes, ...)
└── proxy.ts                  Route guard (replaces LogedinAuthGuard)
```

Rules of thumb:

- `app/` files stay thin. Logic lives in `features/`.
- A feature may import from `components/`, `lib/`, `config/`, `i18n/` and
  other features' public hooks. `lib/` never imports from `features/`.
- API paths live in `src/lib/api/endpoints.ts`, never inline in components.
- Call `api.get/post/...` from `src/lib/api/client.ts`. It adds
  `language_code`, `country-id` and `Authorization`, and throws `ApiError`
  for both HTTP errors and `status: false` replies.

## How auth works

- Login stores the JWT in the `${APP_NAME}-USER` cookie and the display name
  in `${APP_NAME}-USERNAME`, the same cookie names Angular used. "Keep me
  signed in" unchecked makes them browser-session cookies.
- `src/proxy.ts` redirects signed-out users away from protected routes
  (`/checkout`, `/myaccount`, `/order`, ...) to `/login?returnUrl=...`, and
  signed-in users away from `/login`, `/sign-up`, etc.
- The root layout reads the cookies on the server, so the first paint
  already shows the right user and language. Client components use
  `useSession()` and `useI18n()`.
- A 401 from the API clears the session automatically.
- Encrypted route tokens (`/verify-email/:token`, `/reset-password/:token`)
  are byte-compatible with the Angular app's `crypto-ts` output.

## Adding a new screen

1. Add API paths to `lib/api/endpoints.ts`.
2. Create `features/<name>/api.ts` → `hooks.ts` → `views/<screen>-view.tsx`.
3. Add `app/(shop)/<route>/page.tsx` that renders the view and exports `metadata`.
4. If it needs login, add the prefix to `PROTECTED_ROUTE_PREFIXES` **and**
   the literal `matcher` in `src/proxy.ts`.
