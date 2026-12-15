"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { ProductImage } from "./product-image";

export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [active, setActive] = useState(0);
  return (
    <div className="space-y-3">
      <ProductImage
        src={images[active] ?? images[0]}
        alt={images.length > 1 ? name + " — photo " + (active + 1) + " of " + images.length : name}
        sizes="(min-width: 768px) 50vw, 100vw"
        preload={active === 0}
        fit="contain"
        className="aspect-[4/5] rounded-xs border border-line sm:aspect-[5/6]"
      />
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto p-1.5" role="group" aria-label="Product photos">
          {images.map((src, index) => (
            <button
              key={src + index}
              type="button"
              onClick={() => setActive(index)}
              aria-label={"Show photo " + (index + 1)}
              aria-pressed={index === active}
              className={cn("relative size-17 shrink-0 overflow-hidden rounded-xs border-2 transition-colors sm:size-20", index === active ? "border-forest" : "border-line hover:border-line-strong")}
            >
              <Image src={src} alt="" fill sizes="80px" className="object-cover object-top" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
