# Confirmed orders, payments and notifications (future)

The current system is deliberately a **catalogue and inquiry** system: no payments, no stock reservation, no automated confirmations. This note outlines what a server-side upgrade would need, so it can be planned and costed before any work starts.

> The site is now a static, frontend-only build (no server or database). Everything below needs a backend again — the earlier Firebase-backed version with the admin dashboard, Firestore inquiries and server actions is in git history at commit `5a1a72b` — and Cloud Functions or a server host, which on Firebase means the paid Blaze plan.

## What changes

| Today | With online ordering |
| --- | --- |
| Inquiry stored as `pending`; owner confirms manually | Order lifecycle: `awaiting_payment → paid → accepted → ready/out_for_delivery → completed`, plus `cancelled/refunded` |
| Customer pays as arranged on WhatsApp | Payment gateway (e.g. Razorpay, Cashfree, Stripe India) |
| No capacity limits | Daily capacity / slot limits, per-product stock |
| WhatsApp click-to-chat | Optional WhatsApp Business Platform templates, email or SMS notifications |

## Architecture

1. **Order creation (server):** reuse `prepareOrder()` to re-price the basket, then create an `orders/{id}` document in a Firestore **transaction** that also decrements slot capacity or stock. Store the price snapshot (already done for inquiries).
2. **Payment:** create a gateway order server-side with the amount in paise from Firestore (never from the browser), and return only the gateway's public checkout token.
3. **Webhook:** a route handler (`/api/payments/webhook`) verifies the gateway signature, makes the update idempotent (store processed event IDs), and moves the order to `paid`. Never mark an order paid from the client redirect alone.
4. **Reservation expiry:** unpaid orders release capacity after N minutes (scheduled Cloud Function or Cloud Scheduler job).
5. **Notifications:** send from the webhook or a Firestore-triggered Cloud Function. Business-initiated WhatsApp messages need the WhatsApp Business Platform with approved templates, not click-to-chat links.
6. **Refunds & cancellations:** admin actions calling the gateway refund API, recorded on the order.
7. **Compliance:** publish refund, cancellation and privacy policies; issue GST invoices if registered; keep payment data out of Firestore (the gateway holds it).

## Where it plugs in

- `src/lib/ordering/prepare.ts` — already the server-side pricing authority.
- `src/app/actions/inquiries.ts` — becomes `createOrder` with a payment step.
- `src/app/admin/(panel)/inquiries` — becomes an orders board with the extra statuses.
- `firestore.rules` — add `orders` (admin read; no client writes) and keep the deny-by-default pattern.

Expect added running costs (gateway fees, Cloud Functions, WhatsApp Business Platform conversation charges) and the gateway's KYC/onboarding time.
