# Firebase setup

Use **two Firebase projects** so test data never mixes with real customer data, for example `little-oven-dev` and `little-oven-prod`. Repeat these steps for each.

## 1. Create the project

1. In the [Firebase console](https://console.firebase.google.com/), create a project (Google Analytics is not needed).
2. **Build → Authentication → Get started →** enable **Email/Password**. Do not enable public sign-up flows elsewhere; admin accounts are created manually.
3. **Build → Firestore Database → Create database** in production mode. Choose a region close to your customers (e.g. `asia-south1` Mumbai). The region can't be changed later.
4. **Optional — Build → Storage → Get started.** New buckets require the paid Blaze plan. Skip this on the free Spark plan: photo uploads stay off and admins choose images bundled with the site (see [DEPLOYMENT.md](DEPLOYMENT.md#images-without-firebase-storage)). Set `NEXT_PUBLIC_FIREBASE_STORAGE_ENABLED=true` only after Storage exists.
5. **Project settings → Your apps → Web app (</>)**. Copy the config values into `.env.local` (or `apphosting.yaml`):

```
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=<project-id>.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=<project-id>
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=<project-id>.firebasestorage.app
NEXT_PUBLIC_FIREBASE_APP_ID=...
```

These identify the project; they are not secrets. Security comes from the rules and server checks.

## 2. Deploy security rules and indexes

```bash
firebase login
firebase use --add            # pick the project, give it an alias such as "prod"
firebase deploy --only firestore --project prod     # add ,storage only once Storage is set up (Blaze)
```

Run `npm run test:rules` before deploying rule changes.

## 3. Server credentials

The server uses the Firebase Admin SDK.

- **Firebase App Hosting / Google Cloud:** credentials are automatic. Make sure the App Hosting **build** and **runtime** service accounts can read Firestore (role *Cloud Datastore User*). The runtime account also needs *Storage Object Admin* on the bucket and *Firebase Authentication Admin* to verify sessions. App Hosting normally grants these; check **IAM** if the build fails with "Could not read the catalogue from Firestore".
- **Elsewhere (e.g. Vercel):** create a key under **Project settings → Service accounts → Generate new private key**, and store the whole JSON (one line) as the secret `FIREBASE_SERVICE_ACCOUNT_KEY` in your host's encrypted environment settings. Never commit it. `service-account*.json` is git-ignored as a safeguard.

## 4. Create the owner's admin account

1. **Authentication → Users → Add user** with the owner's email and a strong password.
2. On your computer, authenticate and grant the claim:

```bash
gcloud auth application-default login         # or set FIREBASE_SERVICE_ACCOUNT_KEY
NEXT_PUBLIC_FIREBASE_PROJECT_ID=<project-id> npm run admin:grant -- owner@example.com
```

The owner can now sign in at `/admin`. Revoke access with `--revoke`. Consider enabling multi-factor authentication for admin accounts (Identity Platform upgrade).

## 5. First content

Either add real categories and products in the dashboard, or seed the labelled sample catalogue as a starting point:

```bash
NEXT_PUBLIC_FIREBASE_PROJECT_ID=<project-id> npx tsx scripts/seed.ts --production
```

Sample records show a "Sample" badge and can be removed from the dashboard with **Remove sample content**. Then open **Admin → Settings**, enter the real WhatsApp number and contact details, and save.

## 6. Automatic deletion of old inquiries (TTL)

Inquiries contain personal data and carry an `expireAt` timestamp (default 180 days, `INQUIRY_RETENTION_DAYS`). `firestore.indexes.json` declares TTL policies for `orderInquiries`, `customCakeInquiries` and `rateLimits`, applied by `firebase deploy --only firestore:indexes`. You can also enable them in **Firestore → TTL** with the field `expireAt`. Deletion typically happens within 24 hours of expiry.

## Local development with emulators

No Firebase account is needed: `npm run emulators`, `npm run seed:emulator`, `npm run dev:emulators` (see the README). The `demo-little-oven` project ID can only talk to the emulators, so local testing can't touch production.
