# Boutique Product Catalogue

A responsive, reusable boutique website for sarees, kurtis, salwar suits, lehengas, blouses and accessories. Customers can browse collections, search and filter, view product details and start a WhatsApp conversation about a specific piece.

## Get started

Requires Node.js 22.13 or newer and npm.

~~~sh
npm ci
npm run dev
~~~

Open http://localhost:3000. For a production preview, run `npm run build` followed by `npm start`.

## Customize for a boutique

Edit [src/config/site.ts](src/config/site.ts) for the boutique name, logo, favicon, colours, contact details, social links, currency, hero, announcement, promotion, About page and catalogue. Each deployment uses the configuration included in its build.

| Setting | What to change |
| --- | --- |
| Brand | Replace the name and description. Set `logo` and `favicon` to paths under `/images/` or absolute image URLs. An empty logo uses the boutique name. |
| Theme | Edit the theme colour tokens. Check that accent and text colours are readable against their backgrounds. |
| Contact | Set the boutique’s email, phone, address and hours where applicable. Set `NEXT_PUBLIC_WHATSAPP_NUMBER` in `.env.local` or the build environment, with the international country code. You can also set `contact.whatsapp` directly. |
| Catalogue | Replace the sample products and images. Use unique URL-safe product slugs, an existing category ID, and one or more image paths. Set `price` in major units such as rupees, or omit it for “Price on enquiry.” |
| Merchandising | Set `isFeatured` to show a piece on the home page and `isNew` to include it in New Arrivals alongside its regular category. Choose `available`, `made-to-order` or `sold-out` for availability. |
| Campaign content | Update the hero, announcement, promotion and About content alongside your imagery. |

The default catalogue uses generated fashion imagery and example products. Store local photos in `public/images/` and reference them as `/images/your-photo.webp`. Static hosting serves files at their saved size, so compress photos before adding them.

With a valid number, **Enquire Now** opens WhatsApp with the product name and link filled in. An empty or invalid number routes customers to Contact Us. All settings become public at build time.

## Verification and deployment

- `npm run check` runs ESLint, TypeScript, unit tests and the production build.
- `npx playwright install chromium` installs a browser for `npm run test:e2e`. Set `PLAYWRIGHT_CHANNEL=chrome` or `msedge` to use an installed browser. The browser suite exercises the included sample catalogue.
- `npm run build` exports the site to `out/`. See [Deployment](docs/DEPLOYMENT.md) for hosting, public URLs and indexing.
