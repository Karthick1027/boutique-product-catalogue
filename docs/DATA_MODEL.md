# Data model

All records are validated with the Zod schemas in [src/lib/validation/schemas.ts](../src/lib/validation/schemas.ts), which are the source of truth. Money is stored as **integer paise** (₹1 = 100 paise). Timestamps are Firestore `Timestamp`s, converted to ISO strings when read.

## `categories/{categoryId}`

| Field | Type | Notes |
| --- | --- | --- |
| name | string ≤ 80 | |
| slug | string | unique, `lowercase-with-hyphens` |
| description | string ≤ 300 | |
| imageUrl | string | Storage download URL or "" |
| displayOrder | int | menu order |
| isActive | bool | inactive categories and their products are hidden from the storefront |
| isDemo | bool | sample content |
| createdAt, updatedAt | Timestamp | |

A category with products can't be deleted (server check); deactivate it instead.

## `products/{productId}`

Stable Firestore IDs; the slug can change without breaking baskets or inquiries.

| Field | Type | Notes |
| --- | --- | --- |
| name, slug, categoryId | string | slug unique |
| shortDescription ≤ 200, description ≤ 4000 | string | |
| imageUrls | string[] ≤ 8 | first is the cover; must be this project's Storage URLs |
| basePricePaise | int | price when there are no options (mirrors the lowest option otherwise) |
| variants | `{ id, label, pricePaise, servings, isAvailable }[]` ≤ 12 | each option has its own full price |
| addOns | `{ id, label, pricePaise, isAvailable }[]` ≤ 12 | added per item |
| availability | `"available" \| "unavailable"` | unavailable = shown but not orderable |
| isPublished | bool | drafts are invisible to visitors (rules + server) |
| isFeatured, isBestseller, isSeasonal | bool | badges and home-page sections |
| dietaryLabels | `("eggless"\|"vegetarian"\|"vegan"\|"gluten-free")[]` | only owner-verified labels |
| allergens | string ≤ 600 | shown only when supplied |
| leadTimeHours | int \| null | overrides the default notice |
| allowsInscription, inscriptionMaxLength | bool, int | cake message |
| displayOrder | int | |
| isDemo | bool | |
| createdAt, updatedAt | Timestamp | |

**Pricing rule:** unit price = chosen option price (or base price) + selected add-ons; line total = unit × quantity (1–50).

## `settings/public`

Business settings readable by everyone: `bakeryName`, `tagline`, `logoUrl`, `whatsappNumber` (`+<country><number>`), `contactEmail`, `pickupAddress`, `businessHours[]`, `pickupEnabled`, `deliveryEnabled`, `pickupInfo`, `deliveryInfo`, `deliveryFee { mode: quote|flat|flat_free_above, feePaise, freeAbovePaise }`, `minLeadTimeHours`, `orderingDays[0–6]`, `maxAdvanceDays`, `timeSlots[]`, `socialLinks`, `tax { enabled, label, ratePercent, inclusive }`, `announcement`, `story`, `testimonials[]`. Defaults come from [src/config/site.ts](../src/config/site.ts) until the owner saves.

## `orderInquiries/{id}` (admin-only)

`reference` (e.g. `LO-7K3D9Q`), `status` (`pending → confirmed | declined | completed | cancelled`), customer name and phone, `fulfilment`, `addressLine`, `postalCode`, `preferredDate`, `timeSlot`, `instructions`, **`lines[]` price snapshot** (product, option, add-ons, inscription, quantity, unit and line paise), `totals { subtotalPaise, deliveryFeePaise|null, taxPaise, totalPaise }`, `ownerNote`, `createdAt`, `updatedAt`, `expireAt` (TTL).

## `customCakeInquiries/{id}` (admin-only)

`reference`, `status`, `occasion`, `servings`, `flavour`, `design`, `preferredDate`, `budget`, customer name and phone, `ownerNote`, timestamps, `expireAt`.

## `rateLimits/{hash}` (server-only)

`count`, `windowStart`, `expireAt`. Keys are salted SHA-256 hashes; raw IPs are never stored.

## Admins

Firebase Auth custom claim `admin: true` (no collection). Granted with `npm run admin:grant`.

## Storage layout

`catalog/products/{productId}/{uuid}.{ext}`, `catalog/categories/{categoryId}/…`, `catalog/branding/logo/…`. Public read; admin-only write of JPEG/PNG/WebP/AVIF under 5 MB. Unreferenced images are removed when a product or category is saved or deleted.

## Scaling notes

The public catalogue is read in one cached query and filtered in the browser, which suits a bakery menu of up to several hundred products. Beyond that, move search and pagination to Firestore queries (composite indexes) or a search service.
