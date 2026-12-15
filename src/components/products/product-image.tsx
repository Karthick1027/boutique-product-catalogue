import Image from "next/image";
import { ImageIcon } from "lucide-react";
import { cn } from "@/lib/cn";

export function ProductImage({ src, alt, sizes, preload, fit = "cover", className }: {
  src?: string;
  alt: string;
  sizes: string;
  preload?: boolean;
  fit?: "cover" | "contain";
  className?: string;
}) {
  return (
    <div className={cn("relative overflow-hidden bg-cream", className)}>
      {src ? (
        <Image src={src} alt={alt} fill sizes={sizes} preload={preload} className={cn("transition-transform duration-500 motion-safe:group-hover:scale-[1.035]", fit === "contain" ? "object-contain" : "object-cover object-top")} />
      ) : (
        <div className="absolute inset-0 grid place-items-center text-terracotta-deep">
          <ImageIcon aria-hidden="true" strokeWidth={1.25} size={36} />
        </div>
      )}
    </div>
  );
}
