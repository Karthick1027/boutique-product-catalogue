# Deploy the boutique catalogue

1. Set the client’s brand, catalogue and contact details in [src/config/site.ts](../src/config/site.ts).
2. Copy the values in [.env.example](../.env.example) into your local or hosting build environment. Set `NEXT_PUBLIC_SITE_URL` to the public origin, including HTTPS. Set `NEXT_PUBLIC_SITE_ENV=production` when the real catalogue is ready for indexing.
3. Run `npm ci` and `npm run build`. The build writes the static website to `out/`.
4. Publish `out/` on a static host that serves clean URLs such as `/collections` from `collections.html` and returns `404.html` with HTTP status 404 for missing paths.

## Firebase Hosting

Install and sign in to the Firebase CLI, then select the client’s project with `firebase use --add`. The included `firebase.json` enables clean URLs and configures response headers. Run `npm run deploy:hosting` to build and deploy to the selected project. You can also target a project explicitly using `firebase deploy --only hosting --project YOUR_PROJECT_ID` after a build.

## Firebase Analytics

The catalogue initializes Firebase Analytics in supported browsers when built with `NEXT_PUBLIC_SITE_ENV=production`. For another boutique, update the Firebase web app settings in [src/components/layout/firebase-analytics.tsx](../src/components/layout/firebase-analytics.tsx) before building.

To include Next.js client-side route changes in page views, enable browser-history-based page changes in the web stream's [Enhanced measurement settings](https://developers.google.com/analytics/devguides/collection/ga4/single-page-applications?implementation=browser-history). Check page views in Google Analytics after publishing.


## Verify the published site

Open the home, collections, product, about and contact pages. Check `/sitemap.xml`, open a direct product link and confirm that **Enquire Now** points to the client’s WhatsApp number with the selected product name. Rebuild and republish after changing any settings or products.
