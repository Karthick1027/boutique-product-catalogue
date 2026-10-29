"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { isLocalImage, ProductImage } from "./product-image";

export function ProductGallery({ images, name, categoryHint, muted }: { images: string[]; name: string; categoryHint: string; muted?: boolean }) {
  const [active, setActive] = useState(0);
  const current = images[active] ?? images[0];

  return (
    <div className="space-y-3">
      <ProductImage
        src={current}
        alt={images.length > 1 ? `${name} — photo ${active + 1} of ${images.length}` : name}
        categoryHint={categoryHint}
        sizes="(min-width: 1024px) 50vw, 100vw"
        preload
        muted={muted}
        className="aspect-square rounded-3xl border border-line sm:aspect-[5/4] lg:aspect-square"
      />
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none" role="group" aria-label="Product photos">
          {images.map((src, index) => (
            <button
              key={src}
              type="button"
              onClick={() => setActive(index)}
              aria-label={`Show photo ${index + 1}`}
              aria-pressed={index === active}
              className={cn(
                "relative size-18 shrink-0 overflow-hidden rounded-xl border-2 transition-colors sm:size-20",
                index === active ? "border-forest" : "border-transparent opacity-80 hover:opacity-100",
              )}
            >
              <Image src={src} alt="" fill sizes="80px" className="object-cover" unoptimized={isLocalImage(src)} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
