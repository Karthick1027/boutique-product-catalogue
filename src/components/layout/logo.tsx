import { Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { site } from "@/config/site";
import { cn } from "@/lib/cn";

export function Logo({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link href="/" className={cn("inline-flex min-h-12 items-center", inverse && "focus-visible:outline-on-accent")} aria-label={site.name + " home"}>
      {site.logo ? (
        <span className="relative h-10 w-32 sm:h-12 sm:w-44">
          <Image src={site.logo} alt="" fill sizes="(min-width: 640px) 176px, 128px" className="object-contain object-left" />
        </span>
      ) : (
        <span className={cn("flex items-center gap-2.5", inverse ? "text-on-accent" : "text-forest")}>
          <span className="grid size-7 shrink-0 rotate-45 place-items-center border border-current sm:size-8">
            <Sparkles className="-rotate-45" size={16} strokeWidth={1.25} aria-hidden="true" />
          </span>
          <span className="min-w-0 leading-none">
            <span className="block text-2xl font-semibold tracking-tight sm:text-[1.75rem]">{site.name}</span>
            {site.tagline && <span className="mt-1 block text-[0.56rem] font-semibold tracking-[0.18em] uppercase">{site.tagline}</span>}
          </span>
        </span>
      )}
    </Link>
  );
}
