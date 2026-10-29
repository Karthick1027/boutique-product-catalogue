import Image from "next/image";
import { artKindFor, artTints, BakeryArt } from "@/components/ui/bakery-art";
import { cn } from "@/lib/cn";

/** Emulator and other local URLs can't go through the image optimiser (SSRF protection). */
export function isLocalImage(src: string): boolean {
  return src.startsWith("http://127.0.0.1") || src.startsWith("http://localhost");
}

type ProductImageProps = {
  src?: string | null;
  alt: string;
  categoryHint: string;
  sizes: string;
  preload?: boolean;
  className?: string;
  /** Muted look for unavailable products. */
  muted?: boolean;
};

/** Product photo, or a soft illustrated placeholder until a photo is uploaded. */
export function ProductImage({ src, alt, categoryHint, sizes, preload, className, muted }: ProductImageProps) {
  const kind = artKindFor(categoryHint);
  return (
    <div className={cn("relative overflow-hidden", !src && artTints[kind], className)}>
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          preload={preload}
          unoptimized={isLocalImage(src)}
          className={cn("object-cover transition-transform duration-500 ease-[var(--ease-gentle)]", muted && "opacity-70 grayscale-[35%]")}
        />
      ) : (
        <div className={cn("absolute inset-0 flex items-center justify-center p-[14%]", muted && "opacity-60 grayscale-[35%]")}>
          <BakeryArt kind={kind} className="max-h-full drop-shadow-[0_6px_10px_rgb(52_37_31/0.08)]" />
        </div>
      )}
    </div>
  );
}
