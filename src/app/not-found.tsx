import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-24 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-terracotta-deep">404</p>
      <h1 className="mt-3 text-4xl font-semibold">Page not found</h1>
      <p className="mt-3 max-w-md text-muted">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
      <Link href="/" className="mt-8 inline-flex min-h-11 items-center rounded-full bg-forest px-6 font-medium text-ivory hover:bg-forest-900">
        Back to the bakery
      </Link>
    </main>
  );
}
