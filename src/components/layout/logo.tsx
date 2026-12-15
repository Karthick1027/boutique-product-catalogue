import Image from "next/image";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { site } from "@/config/site";

export function Logo() {
  return (
    <Link href="/" className="inline-flex min-h-12 items-center gap-2.5" aria-label={site.name + " home"}>
      {site.logo ? (
        <span className="relative h-10 w-40 sm:h-12 sm:w-52">
          <Image src={site.logo} alt={site.name} fill sizes="(min-width: 640px) 208px, 160px" className="object-contain object-left" />
        </span>
      ) : (
        <>
          <Sparkles className="size-5 shrink-0 text-terracotta-deep" strokeWidth={1.35} aria-hidden="true" />
          <span className="font-serif text-lg leading-tight tracking-tight sm:text-[1.35rem]">{site.name}</span>
        </>
      )}
    </Link>
  );
}
