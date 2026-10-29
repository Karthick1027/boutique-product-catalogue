import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/admin/login-form";
import { Alert } from "@/components/ui/alert";
import { brand } from "@/config/site";
import { isFirebaseConfigured } from "@/lib/firebase/env";

export const metadata: Metadata = { title: "Sign in" };

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#F6F2EA] px-safe py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <p className="font-serif text-3xl font-semibold text-forest">{brand.name}</p>
          <p className="mt-1 text-sm font-medium uppercase tracking-[0.14em] text-muted">Owner dashboard</p>
        </div>
        <div className="rounded-3xl border border-line bg-surface p-6 shadow-lift sm:p-8">
          <h1 className="mb-6 text-2xl font-semibold">Sign in</h1>
          {isFirebaseConfigured ? (
            <LoginForm />
          ) : (
            <Alert tone="warning" title="The dashboard isn't connected yet">
              <p>
                Firebase hasn&apos;t been configured for this deployment, so there is no admin account to sign in to. The storefront is showing
                the sample catalogue.
              </p>
              <p className="mt-2">
                To enable the dashboard, add the Firebase settings described in <code>.env.example</code> and{" "}
                <code>docs/FIREBASE_SETUP.md</code>, or run the local emulators with <code>npm run dev:emulators</code>.
              </p>
            </Alert>
          )}
        </div>
        <p className="mt-6 text-center text-sm">
          <Link href="/" className="inline-flex min-h-11 items-center text-forest hover:underline">
            ← Back to the storefront
          </Link>
        </p>
      </div>
    </main>
  );
}
