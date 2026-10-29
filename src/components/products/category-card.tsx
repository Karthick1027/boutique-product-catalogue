import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { artKindFor, artTints, BakeryArt } from "@/components/ui/bakery-art";
import { cn } from "@/lib/cn";
import type { Category } from "@/types";
import { isLocalImage } from "./product-image";

export function CategoryCard({ category, count }: { category: Category; count: number }) {
  const kind = artKindFor(category.slug);
  return (
    <Link
      href={`/menu?category=${category.slug}`}
      className="group flex h-full items-center gap-3 rounded-2xl border border-line bg-surface p-3 shadow-soft transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:shadow-lift sm:gap-4 sm:p-4"
    >
      <span className={cn("relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl sm:size-20", !category.imageUrl && artTints[kind])}>
        {category.imageUrl ? (
          <Image src={category.imageUrl} alt="" fill sizes="80px" className="object-cover" unoptimized={isLocalImage(category.imageUrl)} />
        ) : (
          <BakeryArt kind={kind} className="w-[80%]" />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-serif text-lg leading-tight font-semibold text-espresso sm:text-xl">{category.name}</span>
        <span className="mt-1 block text-sm text-muted">
          {count} {count === 1 ? "item" : "items"}
        </span>
      </span>
      <ArrowRight className="size-5 shrink-0 text-sage-deep transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
    </Link>
  );
}
