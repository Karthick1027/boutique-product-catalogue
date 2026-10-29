# Deployment

Nothing in this guide should be done without the bakery owner's approval where it costs money or changes public infrastructure: **enabling billing, buying a domain and changing DNS are owner decisions.**

## Choose a host

| | Firebase App Hosting (recommended) | Vercel |
| --- | --- | --- |
| Next.js support | Server rendering, Cache Components, image optimisation | Native |
| Firebase credentials | Automatic (no key file) | Service-account key stored as an encrypted env var |
| Plan | **Requires the Blaze (pay-as-you-go) plan** — it does not run on the free Spark plan | Hobby plan is for non-commercial use; a bakery business needs **Pro** |
| Cost for a small bakery | Usually low, but usage-based: Cloud Run, Cloud Build, Artifact Registry, egress | Fixed monthly seat price plus usage |

Firebase Authentication, Firestore and Storage are needed either way. Blaze includes the same free quotas as Spark, so a small site may stay within them, but **set a budget alert** (below). Cloud Storage for new projects also generally requires Blaze.

## Environments

- **Development:** emulators (`npm run dev:emulators`) — no cloud resources.
- **Staging (optional):** separate Firebase project + App Hosting backend with `NEXT_PUBLIC_SITE_ENV=staging` → `noindex` and `robots.txt` disallows everything.
- **Production:** its own Firebase project with `NEXT_PUBLIC_SITE_ENV=production`.

Keep the code in a **private GitHub repository**; App Hosting deploys from it.

## Firebase App Hosting

1. Complete [FIREBASE_SETUP.md](FIREBASE_SETUP.md) for the production project and upgrade it to Blaze (owner approval).
2. Fill in the placeholders in [`apphosting.yaml`](../apphosting.yaml).
3. Create the rate-limit salt secret:
   ```bash
   firebase apphosting:secrets:set RATE_LIMIT_SALT   # paste a long random value
   ```
4. Create the backend and connect the GitHub repository (live branch `main`, root directory `/`):
   ```bash
   firebase apphosting:backends:create --project <project-id>
   ```
5. Push to `main` to trigger a rollout. The build prerenders catalogue pages, so the build service account needs Firestore read access (see FIREBASE_SETUP §3).
6. Deploy rules and indexes: `firebase deploy --only firestore:rules,firestore:indexes,storage`.
7. Sign in at `https://<backend-url>/admin`, enter the real business details in **Settings**, add products, then **Remove sample content**.

## Vercel (alternative)

1. Import the GitHub repository. Framework preset: Next.js. Node 22.
2. Add every variable from `.env.example` in **Settings → Environment Variables**, marking `FIREBASE_SERVICE_ACCOUNT_KEY` and `RATE_LIMIT_SALT` as sensitive. Use separate values for Preview and Production, and set `NEXT_PUBLIC_SITE_ENV=production` for Production only.
3. Deploy rules with the Firebase CLI as above.

## Custom domain (after the owner registers it)

- App Hosting: **App Hosting → backend → Settings → Domains → Add custom domain**, then add the DNS records it shows at the registrar.
- Vercel: **Project → Settings → Domains**.
- Set `NEXT_PUBLIC_SITE_URL=https://<domain>` and redeploy so canonical URLs and the sitemap use it. Add the domain to **Firebase Auth → Settings → Authorized domains**.
- HTTPS certificates are issued automatically by both hosts.

## Monitoring, budgets and recovery

- **Budget alert:** Google Cloud console → Billing → Budgets & alerts → e.g. ₹500/month with alerts at 50/90/100%.
- **Logs:** App Hosting → Logs (Cloud Logging). Server errors are logged with context; no customer details are logged.
- **Usage:** Firebase console → Usage and billing; Firestore → Usage.
- **Backups:** enable Firestore **Point-in-time recovery** and scheduled backups (Firestore → Disaster recovery), or a weekly `gcloud firestore export gs://<backup-bucket>`. Product images live in Storage; enable Object Versioning on the bucket to recover deleted images.
- **Rollback:** App Hosting → Rollouts → roll back to a previous build; or `git revert` and push.
- **Lost admin access:** create a new user in the console and run `npm run admin:grant`.
- **Rules mistake:** `git revert` the rules change and `firebase deploy --only firestore:rules,storage`.

## Production checklist

- [ ] Separate production Firebase project on Blaze, with a budget alert (owner approved)
- [ ] Email/Password auth enabled; owner account created; `admin:grant` run; MFA considered
- [ ] Rules and indexes deployed; `npm run test:rules` passing
- [ ] TTL policy active on `expireAt` for inquiries and rate limits
- [ ] `apphosting.yaml` / host env vars filled; `RATE_LIMIT_SALT` secret set
- [ ] `NEXT_PUBLIC_SITE_ENV=production` and `NEXT_PUBLIC_SITE_URL` set to the real domain
- [ ] Real WhatsApp number saved in Admin → Settings and tested end to end on a phone
- [ ] Contact details, hours, delivery rules, lead time, ordering days and time slots reviewed by the owner
- [ ] Real products and photos added; sample content removed
- [ ] Allergen and dietary labels verified by the owner for every product that shows them
- [ ] Privacy notice reviewed (what inquiry data is stored and for how long)
- [ ] `npm run check` and `npm run test:e2e:emulators` passing
- [ ] Custom domain connected, HTTPS working, domain added to Auth authorized domains
- [ ] Sitemap submitted in Google Search Console (no ranking is guaranteed)
- [ ] Firestore backups / PITR enabled
