import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "whatsapp";
type Size = "md" | "lg";

const variants = {
  primary: "bg-forest text-on-accent hover:bg-forest-900",
  secondary: "border border-line-strong bg-surface text-forest hover:bg-cream",
  whatsapp: "bg-forest text-on-accent hover:bg-forest-900",
};

export function buttonClasses(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(
    "inline-flex items-center justify-center gap-2.5 rounded-xs text-center text-sm font-semibold transition-colors disabled:opacity-55",
    variants[variant],
    size === "lg" ? "min-h-13 px-6" : "min-h-11 px-4",
    className,
  );
}

type Options = { variant?: Variant; size?: Size };

export function Button({ variant, size, className, type = "button", ...props }: ComponentProps<"button"> & Options) {
  return <button type={type} className={buttonClasses(variant, size, className)} {...props} />;
}

export function ButtonLink({ variant, size, className, ...props }: ComponentProps<typeof Link> & Options) {
  return <Link className={buttonClasses(variant, size, className)} {...props} />;
}
