# Deployment (free, static)

The site is a **static export**: `npm run build` writes plain HTML, CSS, JavaScript and images to `out/`. There is no server, database, Firebase SDK, Cloud Functions, Storage or App Hosting, so it runs on the free **Firebase Hosting (Spark plan)** — or any static host — at no cost and with no billing account.

Nothing in this guide enables billing, creates paid resources or deploys automatically. Buying a domain and changing DNS are the bakery owner's decisions.

## What works without a backend

| Feature | Static site | How |
| --- | --- | --- |
| Home, menu, search, filters, product pages | Yes | Prerendered from `src/content/bakeries/<id>` |
| Basket | Yes | Saved in the visitor's browser (localStorage), per site |
| Checkout and custom-cake inquiry | Yes | Message built in the browser, opened in WhatsApp |
| Bakery branding, menu, WhatsApp number | Yes | One build per bakery (`NEXT_PUBLIC_BAKERY_ID`) |
| Changing products, prices or settings | Edit the bakery's files and redeploy | No admin dashboard |
| Admin dashboard, sign-in, photo uploads | **No** — removed | Needed a server, Auth and Storage |
| Saving inquiries / order history / reference codes | **No** — removed | Orders live in the bakery's WhatsApp chats |
| Abuse protection (rate limiting) | Not needed | Nothing is stored; messages go only to WhatsApp |

## Firebase Hosting (the-little-oven.web.app)

One-time: `npm i -g firebase-tools` and `firebase login`. The project `the-little-oven` is the `default`/`prod` alias in [.firebaserc](../.firebaserc). [firebase.json](../firebase.json) contains **only** a `hosting` section — public folder `out`, `cleanUrls`, security and cache headers — so a deploy can't touch Firestore or Storage.

```bash
npm ci                                   # or npm install
npm run check                            # lint, types, unit tests, static build → out/
npm start                                # optional: preview out/ at http://localhost:3000
firebase deploy --only hosting --project prod
```

(`npm run deploy:hosting` runs the build and that deploy command together.)

For search engines and correct canonical links, build with the live address:

```bash
NEXT_PUBLIC_SITE_URL=https://the-little-oven.web.app NEXT_PUBLIC_SITE_ENV=production npm run build
firebase deploy --only hosting --project prod
```

Leave `NEXT_PUBLIC_SITE_ENV` unset (noindex) while the menu still shows sample products.

**Verify:** open https://the-little-oven.web.app — the bakery home page (not the Firebase welcome page) → **Menu** → a product → add to basket → **Checkout** → fill in the form → **Continue to WhatsApp**: the link opens `wa.me/<the bakery's number>`. Open a nested page such as `/products/chocolate-truffle-cake` directly and refresh it; an unknown address shows the site's 404 page. **Rollback:** Firebase console → Hosting → Release history → roll back.

### More bakeries on Firebase Hosting

Each bakery is its own build and its own Hosting site, so they never share data:

```bash
firebase hosting:sites:create rose-and-crumb --project prod        # once; free on Spark
NEXT_PUBLIC_BAKERY_ID=rose-and-crumb NEXT_PUBLIC_SITE_URL=https://rose-and-crumb.web.app npm run build
firebase deploy --only hosting:rose-and-crumb --project prod
```

The `hosting:rose-and-crumb` target needs a one-time `firebase target:apply hosting rose-and-crumb rose-and-crumb --project prod` and a matching `"target": "rose-and-crumb"` entry in `firebase.json` (turn `hosting` into an array with one entry per site). Alternatively use a separate Firebase project per client.

## Vercel (alternative)

Vercel's Hobby plan is free but limited to **non-commercial** use ([fair use guidelines](https://vercel.com/docs/limits/fair-use-guidelines)); a business site needs Pro. To use it: import the GitHub repository at vercel.com → Add New → Project, keep the Next.js preset, add `NEXT_PUBLIC_BAKERY_ID` (and optionally `NEXT_PUBLIC_SITE_ENV=production`) under Environment Variables, and deploy. Vercel serves the static export; no other variables are needed.

## Adding a bakery

1. Copy `src/content/bakeries/little-oven` to `src/content/bakeries/<new-id>`; set `id`, `brand`, `settings` (especially `whatsappNumber`, e.g. `"+91 98765 43210"`), `theme`, `heroImage`, `home`, categories and products. Set `isDemo: false` on real products.
2. Add its images to `public/images` (WebP ~1200 px, under ~300 KB) and the logo via `settings.logoUrl: "/images/<file>"`.
3. Register it in `src/content/bakeries/index.ts`.
4. `npm test` (validates every bakery), then `NEXT_PUBLIC_BAKERY_ID=<new-id> npm run dev` to check it.
5. Deploy as above to its own Hosting site or project.

All of this is public website content. Do not put private data in these files.

## Custom domain

Firebase console → Hosting → **Add custom domain** → add the DNS records it shows at the registrar (HTTPS is automatic). Then rebuild with `NEXT_PUBLIC_SITE_URL=https://<domain>` and deploy.

## Cost

Firebase Hosting on Spark: free within 10 GB storage and 10 GB/month transfer (the Usage tab shows both); if exceeded, the site is limited until the next month rather than billed. Nothing else in this project uses Firebase.

## Production checklist

- [ ] Real WhatsApp number in the bakery's `settings.whatsappNumber`, tested on a phone end to end
- [ ] Real products (with `isDemo: false`), prices, photos, allergens and dietary labels verified by the owner; sample products removed
- [ ] Contact details, hours, delivery rules, lead time, ordering days and time slots reviewed by the owner
- [ ] `npm run check` and `npm run test:e2e` passing
- [ ] Built with `NEXT_PUBLIC_SITE_URL` (live address) and `NEXT_PUBLIC_SITE_ENV=production`
- [ ] `firebase deploy --only hosting --project prod`; live site checked on mobile and desktop
- [ ] Optional: custom domain connected
