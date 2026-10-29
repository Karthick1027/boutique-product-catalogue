# QA report

Run on 2026-10-29, Windows 11, Node 22.23, Next.js 16.4.3, Chromium (Playwright 1.64). All results below come from test runs that were actually executed; nothing here is extrapolated.

## Results

| Suite | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | 0 problems |
| Types | `npm run typecheck` | 0 errors |
| Unit & component | `npm test` | **100 / 100 passed** (8 files) |
| Security rules | `npm run test:rules` | **14 / 14 passed** (Firestore + Storage emulators) |
| Storefront E2E | `npm run test:e2e` | **90 passed**, 3 skipped by design (sticky-bar check only applies < 1024 px) |
| Ordering flow repeated | `-g "customer configures" --repeat-each 5` | **10 / 10 passed** |
| Admin E2E (emulators) | `npm run test:e2e:emulators` | **16 / 16 passed** |
| Production build | `npm run build` | Succeeded (static, partially prerendered and dynamic routes as expected) |

The admin suite was run against isolated emulator ports (`--config` with Firestore 8780, Auth 9959, Storage 9969) so it couldn't interfere with a developer's own emulators; the default script uses `firebase.json`.

## What is covered

- **Pricing & basket:** option prices, add-ons, quantity limits, inscriptions, unavailable options/products, merging, editing, reconciliation with price changes, paise formatting, delivery-fee rules, inclusive/exclusive tax.
- **WhatsApp:** message content, URL encoding round-trip, fallback endpoint, Indian number normalisation (`98765 43210` → `919876543210`), refusal to build links without a valid bakery number.
- **Checkout:** required fields, delivery-only address, consent, honeypot, server-side re-pricing, lead time and closed days, time slots, server errors, "awaiting confirmation" hand-off.
- **Admin authorization:** every server action refuses missing, forged, revoked and non-admin sessions *before* touching Firestore; session endpoint rejects cross-site, non-admin and stale sign-ins; uploads reject non-admins, fake images (SVG named `.png`), path tricks and files over 5 MB.
- **Security rules:** published/draft visibility, admin-only writes and shape validation, inquiries admin-only and not client-creatable, rate-limit docs server-only, default deny, Storage type/size/role limits.
- **Admin flows (real emulators):** non-admin refused; forged cookie refused; create product with image upload → visible on storefront → edit price → toggle unavailable → delete; category with products can't be deleted; settings propagate to the storefront; **bakery WhatsApp number: invalid input rejected with a message, saved normalised, reloaded from Firestore, enables checkout with a `wa.me/91…` link, clearing it disables checkout**; checkout stored as a pending inquiry and confirmed by the owner; sign-out ends the session.
- **SEO & access:** non-production `noindex` and `robots.txt` disallow, canonical/OG tags, sample products excluded from the sitemap, admin `X-Robots-Tag`, skip link and visible focus, reduced-motion.

## Responsive QA

Tested in Chromium device emulation (not on physical phones or tablets). Each listed page was loaded at every viewport and checked automatically for horizontal overflow, a visible `h1`, and control height ≥ 40 px; full-page screenshots were reviewed manually for a sample of sizes.

| Viewport | Storefront pages | Admin pages |
| --- | --- | --- |
| 360 × 800 small mobile | ✅ | ✅ |
| 390 × 844 mobile | ✅ | ✅ |
| 430 × 932 large mobile | ✅ | ✅ |
| 768 × 1024 tablet portrait | ✅ | ✅ |
| 1024 × 768 tablet landscape | ✅ | ✅ |
| 1366 × 768 laptop | ✅ | ✅ |
| 1920 × 1080 desktop | ✅ | ✅ |
| 683 × 384 (1366 × 768 at 200 % zoom) | ✅ | ✅ |

Storefront pages: home, menu, product detail, basket, checkout, custom cake, admin login. Admin pages: dashboard, products, add product, edit product, categories, inquiries, settings. Also checked per viewport: mobile menu/drawer opens, fits and closes with Escape (focus returns); desktop navigation and search visible ≥ 1024 px; basket edit dialog fits the viewport; mobile checkout bar never covers basket controls; admin uses cards instead of the table below 1280 px with Edit/Delete reachable.

### Issues found and fixed

1. Checkout and custom-cake forms collapsed into a narrow column at every width (floated `<legend>` next to a grid row) — fieldsets changed to flex columns.
2. Mobile header showed the desktop WhatsApp button and wrapped the logo onto three lines — utility conflict fixed, logo no longer wraps, redundant search icon hidden below 380 px.
3. Single-column product cards at 360 px were very tall — 4:3 images below 380 px.
4. Admin dashboard overflowed at 360 px (truncated text widening a grid track) — `min-w-0` / explicit single-column grids.
5. Admin product table at 1024 px clipped the Delete/View actions — table only from 1280 px, cards below.
6. Searching the menu and tapping a product quickly could bounce back to the menu — URL now updated synchronously, no deferred history writes.
7. Screen readers heard "EditChocolate Truffle Cake" — explicit `aria-label`s.
8. Admin pages logged "unstable `Date.now()` while prerendering" during per-session prerendering — session checks now run with `connection()`.
9. A product URL visited before the product existed (e.g. by the editor preview's link prefetch) could keep serving a cached 404 — preview card has no link; product mutations revalidate the product path.
10. Disabled checkout button gave no reason nearby — explanation (plus a development-only setup hint) now sits under the button.

## Known limitations

- No testing on physical devices or Safari/Firefox engines; only Chromium emulation.
- Under heavy parallel load on the test machine, server actions occasionally took up to ~9 s; tests allow 30 s for the WhatsApp hand-off. Production latency was not measured.
- On Windows, `firebase emulators:exec` sometimes leaves the Firestore emulator (Java) running after a failed run, which then blocks the port; stop the stray `java` process before re-running.
- Sample illustrations stand in for product photography until real photos are uploaded.
