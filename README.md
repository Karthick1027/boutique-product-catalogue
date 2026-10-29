# Bakery catalogue & WhatsApp ordering (static site)

A responsive, frontend-only storefront for a home bakery. Customers browse the menu, choose sizes and add-ons, build a basket and send a ready-made order message to the bakery on WhatsApp. It builds to plain static files (`next build` → `out/`) and runs on free static hosting — Firebase Hosting on the Spark plan or Vercel — with **no server, database, Firebase SDK or credentials**.

> **Ordering model.** This site does **not** take payments or confirm orders, and stores nothing. Checkout prepares a WhatsApp message in the customer's browser; the customer presses Send, and the bakery confirms availability, the final price and payment on WhatsApp. See [docs/FUTURE_PAYMENTS.md](docs/FUTURE_PAYMENTS.md) for adding online payments later.

"The Little Oven" and "Rose & Crumb" are example brands. Their products are labelled samples ("Preview mode" banner, "Sample item" badges) until replaced with a real menu.

## Features

Home page (hero, featured, categories, bestsellers, seasonal, custom-cake banner, how ordering works, story, testimonials when provided, pickup & delivery, FAQ) · menu with name search, category filter, sorting and "show more" paging · product pages with photo gallery, options with their own prices, add-ons, quantity, cake message, lead time, allergen information · basket saved in the browser (localStorage) with editing and price/availability checks against the current menu · checkout with pickup/delivery, date and time-slot rules, consent and a WhatsApp hand-off with fallbacks · custom cake inquiry · one codebase for several bakeries, each with its own name, logo, colours, menu, settings and WhatsApp number.

**Platform** — Next.js 16 (App Router, static export) · TypeScript · Tailwind CSS 4 · Zod 4 · Lucide icons.

## Quick start

Requirements: Node.js 22+, npm.

```bash
npm install
npm run dev                  # http://localhost:3000 (The Little Oven)
NEXT_PUBLIC_BAKERY_ID=rose-and-crumb npm run dev   # another bakery
npm run build && npm start   # build the static site to out/ and preview it like Firebase Hosting
```

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Static export to `out/` |
| `npm start` | Serve `out/` locally with Firebase-Hosting-style clean URLs |
| `npm run lint` / `npm run typecheck` | ESLint / route types + `tsc` |
| `npm test` | Unit and component tests (Vitest + Testing Library), incl. validation of every bakery config |
| `npm run test:e2e` | Playwright tests against two static builds (both example bakeries), all viewports |
| `npm run check` | lint + typecheck + unit tests + build |
| `npm run deploy:hosting` | Build and deploy **only Firebase Hosting** to `the-little-oven` (you run this; it is never automatic) |

Install the Playwright browser once with `npx playwright install chromium`.

## Bakeries: branding, menu and WhatsApp number

Each bakery is a folder in [src/content/bakeries](src/content/bakeries), listed in [src/content/bakeries/index.ts](src/content/bakeries/index.ts):

- `index.ts` — name, tagline, **`settings.whatsappNumber`**, contact details, hours, pickup/delivery and fees, lead time, ordering days, time slots, story, testimonials, logo (`settings.logoUrl`, a file in `public/images`), `theme` colours and hero image.
- `catalog.ts` (or inline) — categories and products: prices in paise, options, add-ons, images (`/images/...`).
- `home.ts` — homepage copy and FAQs.

One build = one bakery, chosen with `NEXT_PUBLIC_BAKERY_ID` (default `little-oven`). Each bakery's site contains only its own data and WhatsApp number. Every config is validated at build time (and by `npm test`): an invalid WhatsApp number, unknown category or bad theme colour stops the build with a clear message. An empty number shows "Ordering isn't set up yet" instead of guessing one.

**Everything in these files is public.** It is compiled into the website's HTML and JavaScript, so never put private information (customer data, passwords, API keys, private notes) there. Per-bakery separation here keeps each site's content apart; it is not access control and must not be used to protect private data.

Images: put files in `public/images` (JPEG/PNG/WebP/AVIF, ideally WebP around 1200 px wide and under 300 KB — static hosting serves them as they are) and reference them as `/images/<file>`.

## Project structure

```
src/
  app/(store)/          home, menu, products/[slug], cart, checkout, custom-cake (all prerendered)
  app/                  layout (bakery theme), sitemap.ts, robots.ts, icon.svg, globals.css
  components/           layout/ products/ cart/ forms/ ui/
  config/site.ts        site URL, locale, currency
  content/bakeries/     one folder per bakery + registry, defaults and theme helper
  lib/
    catalog/ cart/ ordering/ whatsapp/ pricing dates phone   pure, unit-tested logic (runs in the browser)
    data/catalog.ts     reads the active bakery's static catalogue and settings
    validation/         Zod schemas for products, settings and checkout input
  types/
scripts/serve-static.mjs  local static server (npm start, E2E tests)
firebase.json             Firebase Hosting only: serves out/, clean URLs, security headers
tests/    unit/  e2e/
docs/     DEPLOYMENT.md  FUTURE_PAYMENTS.md  QA_REPORT.md
```

`firestore.rules`, `storage.rules` and `firestore.indexes.json` belong to the earlier Firebase-backed version and are unused (not referenced by `firebase.json`, never deployed). The full backend version (admin dashboard, Firestore, uploads) is in git history at commit `5a1a72b`.

## Security notes

- No server, no credentials, no customer data stored anywhere: details exist only in the customer's browser and in the WhatsApp message they choose to send.
- Prices in the WhatsApp message are recalculated from the bakery's catalogue, not from prices saved in the basket. A customer can still edit the message text before sending, so the bakery confirms the final price on WhatsApp — as before.
- Theme colours are validated before being written into the page's CSS; the WhatsApp text is URL-encoded.
- Security headers (`nosniff`, `X-Frame-Options: DENY`, referrer and permissions policies) are set by Firebase Hosting in `firebase.json`.

## Documentation

- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — free deployment to Firebase Hosting or Vercel, adding a bakery, custom domains
- [docs/FUTURE_PAYMENTS.md](docs/FUTURE_PAYMENTS.md) — confirmed orders, payments and notifications later
- [docs/QA_REPORT.md](docs/QA_REPORT.md) — earlier test report (Firebase-backed version)
