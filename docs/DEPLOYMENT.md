# Deployment

Nothing in this guide should be done without the bakery owner's approval where it costs money or changes public infrastructure: **enabling billing, upgrading a plan, buying a domain and changing DNS are owner decisions.**

## Two separate things: hosting and the database

| | What it does | Service | Cost |
| --- | --- | --- | --- |
| **Website hosting** | Builds and runs the Next.js app (pages, checkout, admin, server actions, proxy) | **Vercel** | Hobby is free but **for non-commercial use only** (see below); Pro is paid |
| **Database and sign-in** | Catalogue, settings, inquiries, admin accounts | **Firebase Firestore + Authentication** on the free **Spark** plan | Free within the daily quotas; no billing account needed |

Not used: **Firebase App Hosting** and **Cloud Storage for Firebase** both require the paid Blaze plan. Without Storage, admin photo uploads are turned off and admins choose from the images bundled in `public/images` (see [Images](#images-without-firebase-storage)).

### Is Vercel Hobby allowed for this site?

Vercel's [fair use guidelines](https://vercel.com/docs/limits/fair-use-guidelines) restrict Hobby to **non-commercial personal use**; examples of commercial use include advertising the sale of a product and *receiving payment to create or host the site*. A real bakery taking orders, or a site you build for a paying client, is commercial, so it needs **Vercel Pro** (paid) or another host whose free tier allows commercial use. Hobby is fine for a personal demo or portfolio preview. The setup below is identical on Hobby and Pro.

## Environments

- **Development:** emulators (`npm run dev:emulators`) — no cloud resources. Unchanged.
- **Preview:** every Vercel preview deployment. `NEXT_PUBLIC_SITE_ENV` is not `production` there, so it sends `noindex`.
- **Production:** Firebase project `the-little-oven` + the Vercel Production environment with `NEXT_PUBLIC_SITE_ENV=production`.

## 1. Firebase (Spark plan — free)

In the [Firebase console](https://console.firebase.google.com/project/the-little-oven) for `the-little-oven`:

1. **Firestore Database → Create database** — production mode, location `asia-south1` (Mumbai). The location can't be changed later.
2. **Authentication → Get started → Email/Password** → enable.
3. **Authentication → Users → Add user** — the owner's email and a strong password.
4. **Project settings → Service accounts → Generate new private key.** Keep the downloaded JSON private; it goes into Vercel (step 2) and never into Git or chat.
5. Do **not** click Storage → Get started (it requires Blaze).

Then, from this folder on your computer:

```bash
firebase login
npm run test:rules                                   # rules tests against the emulators
firebase deploy --only firestore --project prod      # Firestore rules + indexes only
```

Use `--only firestore`. A plain `firebase deploy` would also try Storage (fails without Blaze) and, while `firebase.json` contains a `hosting` section, publish the placeholder page in its `public` folder to `the-little-oven.web.app`.

Grant the owner dashboard access (uses the service-account key; run in a terminal where you set it):

```bash
FIREBASE_SERVICE_ACCOUNT_KEY='<paste the JSON on one line>' NEXT_PUBLIC_FIREBASE_PROJECT_ID=the-little-oven npm run admin:grant -- owner@example.com
npm run firebase:check   # read-only connection check, see "Verify" below
```

**TTL (automatic deletion of old inquiries):** `firestore.indexes.json` declares TTL policies on `expireAt`. If the index deploy is rejected on the Spark plan, deploy the rules alone with `firebase deploy --only firestore:rules --project prod` and create the two composite indexes from the links in any "requires an index" error. Without TTL, stored inquiries are not deleted automatically; delete old ones from the dashboard periodically, or set `INQUIRY_STORAGE_ENABLED=false` to store nothing.

## 2. Vercel

1. **Push the code to GitHub** (`main`): the repository `Karthick1027/WhatsApp-ordering-catalogue`. Keep it private.
2. On [vercel.com](https://vercel.com) → **Add New → Project → Import Git Repository** → choose the repository (authorise the Vercel GitHub app for it if asked).
3. **Framework preset:** Next.js (detected). Root directory: `/`. Build command, output directory and install command: leave the defaults. Node.js version: 22.x (from `package.json` `engines`).
4. **Environment variables** (before the first deploy; see the table below). Paste `FIREBASE_SERVICE_ACCOUNT_KEY` as one line and mark it **Sensitive**.
5. **Deploy.** The build reads the catalogue from Firestore to prerender pages, so it fails with "Could not read the catalogue from Firestore" if the database or the key is missing — fix those and redeploy.
6. Copy the production URL (e.g. `https://whatsapp-ordering-catalogue.vercel.app`) and add its hostname under **Firebase console → Authentication → Settings → Authorized domains**.

[`vercel.json`](../vercel.json) runs server functions in `bom1` (Mumbai), next to the Firestore database. Hobby allows one function region.

### Environment variables on Vercel

| Variable | Environments | Required | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Production, Preview | Yes | Public web config (Project settings → Your apps) |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Production, Preview | Yes | `the-little-oven.firebaseapp.com` |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Production, Preview | Yes | `the-little-oven` |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Production, Preview | Yes | Public web config |
| `FIREBASE_SERVICE_ACCOUNT_KEY` | Production, Preview | Yes | **Secret.** Mark Sensitive. Needed at build and runtime |
| `RATE_LIMIT_SALT` | Production, Preview | Yes | **Secret.** Long random string |
| `NEXT_PUBLIC_SITE_ENV` | Production only | Yes | `production` (lets search engines index the site) |
| `NEXT_PUBLIC_SITE_URL` | Production | Optional | Defaults to the Vercel production URL; set it once a custom domain is connected |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | — | Optional | Defaults to `the-little-oven.firebasestorage.app` |
| `NEXT_PUBLIC_FIREBASE_STORAGE_ENABLED` | — | Optional | Leave unset (uploads off). `true` only after setting up Storage on Blaze |
| `INQUIRY_STORAGE_ENABLED`, `INQUIRY_RETENTION_DAYS`, `INQUIRY_RATE_LIMIT` | — | Optional | Defaults: `true`, `180`, `6` |
| `NEXT_PUBLIC_BAKERY_WHATSAPP_NUMBER`, `NEXT_PUBLIC_BAKERY_CONTACT_EMAIL` | — | **Do not set** | Local demo fallbacks only. The bakery's WhatsApp number is saved in Admin → Settings |
| `NEXT_PUBLIC_FIREBASE_USE_EMULATORS` | — | **Do not set** | Local emulators only |

Preview deployments share the production Firebase project unless you give Preview its own project; they're `noindex` but can write real inquiries.

## Optional: forward `the-little-oven.web.app` to the Vercel site

Classic Firebase Hosting (free on Spark) only serves static files, so it **cannot run this app**: checkout, the custom-cake form and every admin action are Server Actions, admin sign-in uses route handlers and an httpOnly cookie, and `src/proxy.ts` guards `/admin`. None of these work in a static export (`output: "export"`), and a catch-all rewrite to `index.html` doesn't make them work either. Serving the app *under* the `web.app` address would need Cloud Functions or Cloud Run, which require Blaze.

What Hosting can do for free is **redirect** every request to the Vercel site (the browser then shows the Vercel address). After the first Vercel deploy, replace the `hosting` section of `firebase.json` with the following, using your real production URL:

```json
"hosting": {
  "public": "n",
  "redirects": [
    { "source": "/:path*", "destination": "https://<your-project>.vercel.app/:path", "type": 301 }
  ]
}
```

and deploy **only Hosting**: `firebase deploy --only hosting --project prod`. Redirects run before static files, so the placeholder page in `n/` is never shown. To stop using Hosting entirely instead: `firebase hosting:disable --project prod`.

## 3. Verify the production URL

1. `https://<your-project>.vercel.app/` — home page loads; no "Preview mode" banner (it only shows the bundled demo catalogue when Firebase isn't connected).
2. `/admin/login` → sign in as the owner → **Settings**: enter the bakery's WhatsApp number (`+91` and 10 digits), contact details and hours → **Save**. Reload the page and check the values stayed.
3. **Products / Categories:** add a category and a product. Photos: **Choose from site images** (uploads are off without Storage).
4. Storefront: `/menu` → search/filter → product page → choose an option/add-on → add to basket → `/cart` → `/checkout` → **Continue to WhatsApp**. The link must open `wa.me/<the number saved in Settings>`; the message says the order is not confirmed until the bakery replies.
5. `/custom-cake` → submit → WhatsApp link to the same number.
6. **Admin → Inquiries** shows both as *pending*.
7. Locally, with the production variables in your shell, `npm run firebase:check` checks the web config, key, Firestore and Auth without writing anything (Storage reports as not set up, which is expected).

## Images without Firebase Storage

- Bundled images live in `public/images` and are listed in [`src/content/image-library.ts`](../src/content/image-library.ts). To add one: copy the file into `public/images` (JPEG/PNG/WebP/AVIF, ideally under 500 KB), add a line to the list, commit and push — Vercel redeploys.
- Admins can only save images from that list or (when Storage is on) their own uploads; other URLs are rejected by the server.
- Vercel optimises images on request; Hobby includes a limited monthly image-optimisation allowance (see Vercel's [image optimisation limits](https://vercel.com/docs/image-optimization/limits-and-pricing)).
- To re-enable uploads later: upgrade Firebase to Blaze, set up Storage, deploy `storage.rules` (`firebase deploy --only storage --project prod`) and set `NEXT_PUBLIC_FIREBASE_STORAGE_ENABLED=true` on Vercel.

## What can cost money

- **Vercel Pro** — required for commercial use (see above); billed monthly per team member, plus usage beyond the included amounts.
- **Firebase Blaze** — only if you later want Storage (photo uploads) or App Hosting. On Spark nothing is billed: when a daily quota is exceeded, requests fail until the quota resets.
- **Custom domain** — bought from a registrar (yearly fee).

## Custom domain (after the owner registers it)

- **Vercel → Project → Settings → Domains → Add**, then add the DNS records it shows at the registrar. HTTPS is automatic.
- Set `NEXT_PUBLIC_SITE_URL=https://<domain>` for Production and redeploy, and add the domain to **Firebase Auth → Settings → Authorized domains**.

## Monitoring and recovery

- **Logs:** Vercel → Project → Logs. Server errors are logged with context; no customer details are logged.
- **Usage:** Vercel → Usage; Firebase console → Usage and billing → Firestore.
- **Backups:** scheduled backups, point-in-time recovery and managed exports all need Blaze. On Spark, keep a copy of each bakery's products, prices and settings outside Firebase (e.g. a spreadsheet) so they can be re-entered.
- **Rollback:** Vercel → Deployments → a previous deployment → **Promote to Production**; or `git revert` and push.
- **Lost admin access:** create a new user in the console and run `npm run admin:grant`.
- **Rules mistake:** `git revert` the rules change and `firebase deploy --only firestore --project prod`.

## Optional later: Firebase App Hosting (Blaze)

[`apphosting.yaml`](../apphosting.yaml) is kept for a possible move to App Hosting, which needs Blaze. It is not used by Vercel. If you move: add `NEXT_PUBLIC_SITE_URL` to it, create the secret with `firebase apphosting:secrets:set RATE_LIMIT_SALT --project prod`, and create the backend with `firebase apphosting:backends:create --project prod`.

## Production checklist

- [ ] Hosting plan chosen that allows commercial use (Vercel Pro or equivalent), or Hobby used only for a non-commercial preview
- [ ] Firestore created (`asia-south1`); Email/Password auth enabled; owner account created; `admin:grant` run
- [ ] `npm run test:rules` passing; `firebase deploy --only firestore --project prod` run
- [ ] Vercel environment variables set; `FIREBASE_SERVICE_ACCOUNT_KEY` and `RATE_LIMIT_SALT` marked Sensitive
- [ ] Production URL added to Firebase Auth authorized domains
- [ ] Real WhatsApp number saved in Admin → Settings and tested end to end on a phone
- [ ] Contact details, hours, delivery rules, lead time, ordering days and time slots reviewed by the owner
- [ ] Real products added; images chosen from the site images; sample content removed
- [ ] Allergen and dietary labels verified by the owner for every product that shows them
- [ ] Privacy notice reviewed (what inquiry data is stored and for how long; TTL status on Spark)
- [ ] `npm run check` and `npm run test:e2e:emulators` passing
- [ ] Custom domain connected (optional), `NEXT_PUBLIC_SITE_URL` set, domain added to Auth authorized domains
