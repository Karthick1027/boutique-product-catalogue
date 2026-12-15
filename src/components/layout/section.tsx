import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-7xl px-safe lg:px-8", className)}>{children}</div>;
}

export function SectionHeading({
  eyebrow, title, description, action, id, as: Heading = "h2", className,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  id?: string;
  as?: "h1" | "h2";
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-4 sm:flex-row sm:items-end", action ? "sm:justify-between" : undefined, className)}>
      <div className="max-w-2xl">
        {eyebrow && <p className="eyebrow mb-3 text-terracotta-deep">{eyebrow}</p>}
        <Heading id={id} className={cn("text-balance text-forest", Heading === "h1" ? "text-5xl leading-[1.04] sm:text-6xl lg:text-7xl" : "text-4xl leading-[1.08] sm:text-5xl lg:text-6xl")}>{title}</Heading>
        {description && <p className="mt-4 max-w-md text-base leading-relaxed text-muted">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
