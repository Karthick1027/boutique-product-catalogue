# The Little Oven — home bakery catalogue & WhatsApp ordering

A responsive storefront and owner dashboard for a home bakery. Customers browse the menu, choose sizes and add-ons, build a basket and send a ready-made order message to the bakery on WhatsApp. The owner manages products, categories, settings and incoming inquiries from a secure dashboard.

> **Ordering model.** This site does **not** take payments or confirm orders. Checkout prepares a WhatsApp message; the customer presses Send, and the bakery confirms availability, the final price and payment on WhatsApp. Stored inquiries stay **pending** until the owner marks them confirmed. See [docs/FUTURE_PAYMENTS.md](docs/FUTURE_PAYMENTS.md) for adding online payments later.

"The Little Oven" is a placeholder brand. No real address, phone number, testimonials or business history are included — those fields stay hidden until the owner fills them in.

## Features

**Storefront** — home page (hero, featured, categories, bestsellers, seasonal, custom-cake banner, how ordering works, story, testimonials when provided, pickup & delivery, FAQ) · menu with name search, category filter, sorting and "show more" paging · product pages with photo gallery, options with their own prices, add-ons, quantity, cake message, lead time, allergen information · persistent basket with editing, price-change and availability warnings · checkout with pickup/delivery, date and time-slot rules, consent and a WhatsApp hand-off with fallbacks · custom cake inquiry form.

**Owner dashboard (`/admin`)** — overview (active/unavailable products, categories, pending inquiries, upcoming requested dates) · products (create, edit, delete with confirmation, image upload/reorder, options, add-ons, availability, featured/bestseller/seasonal, verified dietary labels, live card preview, search and filters) · categories (create, edit, reorder, activate/deactivate, image, protected delete) · inquiries (orders and custom cakes, status workflow, private notes, message customer) · business settings (name, logo, WhatsApp number, email, hours, pickup/delivery and fee rules, lead time, ordering days, time slots, social links, tax, announcement, story, testimonials) · one-click removal of sample content.

**Platform** — Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS 4 · Zod 4 · Firebase Auth, Firestore and Storage · Lucide icons.

## Quick start

Requirements: Node.js 22+, npm. For the local backend: Java 21+ and the Firebase CLI (`npm i -g firebase-tools`).

```bash
npm install
cp .env.example .env.local   # optional; set NEXT_PUBLIC_BAKERY_WHATSAPP_NUMBER to test the WhatsApp hand-off
npm run dev                  # http://localhost:3000
```

Without Firebase settings the storefront runs on the **labelled sample catalogue** ("Preview mode" banner, "Sample item" badges) and `/admin` explains that the dashboard isn't connected. Nothing pretends to be a real backend.

### Full local stack with the Firebase Emulator Suite

```bash
npm run emulators          # terminal 1: Auth, Firestore, Storage + UI on http://127.0.0.1:4000
npm run seed:emulator      # terminal 2: sample catalogue + test accounts
npm run dev:emulators      # terminal 2: Next.js connected to the emulators
```

Sign in at http://localhost:3000/admin with `admin@example.com` / `emulator-only-password` (`staff@example.com` has no admin access). These accounts exist only in the emulator. Emulator data is saved to `./emulator-data` on exit.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / serve it |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generate route types and run `tsc` |
| `npm test` | Unit and component tests (Vitest + Testing Library) |
| `npm run test:rules` | Firestore & Storage security-rules tests (starts emulators) |
| `npm run test:e2e` | Playwright storefront, flow and responsive tests (production build, demo mode) |
| `npm run test:e2e:emulators` | Everything in `test:e2e` plus the admin suite against the emulators |
| `npm run check` | lint + typecheck + unit tests + build |
| `npm run admin:grant -- <email>` | Give an existing Firebase user dashboard access (`--revoke` to remove) |

Install the Playwright browser once with `npx playwright install chromium`.

## Configuration

- **Brand & defaults:** [src/config/site.ts](src/config/site.ts) — bakery name, tagline, reference prefix, default ordering rules, hero image.
- **Homepage copy & FAQ:** [src/content/home.ts](src/content/home.ts).
- **Sample catalogue:** [src/content/demo-catalog.ts](src/content/demo-catalog.ts) (always flagged `isDemo`).
- **Environment variables:** [.env.example](.env.example) documents every variable. `NEXT_PUBLIC_*` values are public by design; secrets are server-only.

### Changing the WhatsApp number

Once Firebase is connected, the owner sets it in **Admin → Settings → Contact** (international format, e.g. `+91 98765 43210`). For a local preview without Firebase only, set `NEXT_PUBLIC_BAKERY_WHATSAPP_NUMBER` in `.env.local` (never on the live site). Numbers without a country code are rejected rather than guessed; until a valid number exists, checkout shows "Ordering isn't set up yet".

## Project structure

```
src/
  app/
    (store)/            storefront: home, menu, products/[slug], cart, checkout, custom-cake
    admin/              login + (panel)/ dashboard, products, categories, inquiries, settings
    actions/            public server actions (order & custom-cake inquiries)
    api/admin/          session (login/logout) and image upload route handlers
    sitemap.ts robots.ts icon.svg layout.tsx globals.css
  components/           layout/ products/ cart/ forms/ admin/ ui/
  config/site.ts        central brand configuration
  content/              homepage copy, sample catalogue
  lib/
    catalog/ cart/ ordering/ whatsapp/   pure business logic (unit tested)
    data/               cached catalogue reads, admin data access layer, inquiry storage
    firebase/           env, Admin SDK (server), client SDK (sign-in only)
    security/           sessions, rate limiting, request checks, upload sniffing
    validation/         Zod schemas — the single source of truth for all data
  proxy.ts              optimistic /admin redirect (real checks are server-side)
  types/
firestore.rules  storage.rules  firestore.indexes.json  firebase.json  apphosting.yaml
scripts/  seed.ts  grant-admin.ts  with-emulator-env.mjs
tests/    unit/  rules/  e2e/
docs/     FIREBASE_SETUP.md  DEPLOYMENT.md  DATA_MODEL.md  FUTURE_PAYMENTS.md  QA_REPORT.md
```

## Security overview

- Admins are Firebase users with the custom claim `admin: true`. Sign-in exchanges a fresh ID token for an **httpOnly, SameSite=Strict session cookie**; every admin page, server action and route handler re-verifies it (including revocation). Hiding UI is never relied on.
- Firestore and Storage rules **deny by default**: visitors can read published products, active categories, public settings and catalogue images only; customer inquiries are readable by admins only and can't be created directly by clients.
- Checkout runs through a server action that validates input, **re-prices every line from the live catalogue**, enforces scheduling rules, rate-limits by hashed IP, uses a honeypot, and stores inquiries with an automatic retention expiry.
- Uploads are admin-only, same-origin, size-limited (5 MB) and type-checked by file signature (JPEG/PNG/WebP/AVIF; SVG rejected).
- Prices are integer paise throughout; each stored inquiry keeps a price snapshot.

## Documentation

- [docs/FIREBASE_SETUP.md](docs/FIREBASE_SETUP.md) — creating the Firebase projects, rules, admin account, TTL
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — Vercel hosting + free Firebase Spark database, environment variables, costs, domains, recovery, checklist
- [docs/DATA_MODEL.md](docs/DATA_MODEL.md) — collections and fields
- [docs/FUTURE_PAYMENTS.md](docs/FUTURE_PAYMENTS.md) — confirmed orders, payments and notifications later
- [docs/QA_REPORT.md](docs/QA_REPORT.md) — test results and responsive QA report
