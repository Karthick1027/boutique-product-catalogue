import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/cn";

/** Text wordmark (or the uploaded logo) linking home. */
export function Logo({ name, logoUrl, onDark, className }: { name: string; logoUrl?: string; onDark?: boolean; className?: string }) {
  return (
    <Link href="/" className={cn("group inline-flex min-h-11 items-center gap-2.5 rounded-lg", className)} aria-label={`${name} — home`}>
      {logoUrl ? (
        <Image src={logoUrl} alt="" width={44} height={44} className="size-9 shrink-0 rounded-full object-contain sm:size-11" unoptimized={logoUrl.startsWith("http://")} />
      ) : (
        <svg viewBox="0 0 40 40" className="size-8 shrink-0 sm:size-9" aria-hidden="true">
          {/* Theme colours, so each bakery's badge matches its palette. */}
          <circle cx="20" cy="20" r="19" style={{ fill: "var(--color-forest)" }} />
          <path d="M11 24c0-6 4-10 9-10s9 4 9 10z" style={{ fill: "var(--color-ivory)" }} />
          <rect x="9" y="24" width="22" height="4" rx="2" style={{ fill: "var(--color-terracotta)" }} />
          <path d="M20 8c2 2 2 4 0 5-2-1-2-3 0-5z" style={{ fill: "var(--color-sage-200)" }} />
        </svg>
      )}
      <span className={cn("truncate font-serif text-[1.2rem] font-semibold leading-none tracking-tight whitespace-nowrap min-[400px]:text-[1.35rem] sm:text-2xl", onDark ? "text-ivory" : "text-forest")}>
        {name}
      </span>
    </Link>
  );
}
