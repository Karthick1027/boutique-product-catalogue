import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function EmptyState({
  icon,
  title,
  children,
  action,
  className,
}: {
  icon?: ReactNode;
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center rounded-xs border border-line bg-surface px-6 py-12 text-center sm:py-16",
        className,
      )}
    >
      {icon && <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-sage-50 text-sage-deep">{icon}</div>}
      <h2 className="text-2xl text-forest sm:text-4xl">{title}</h2>
      {children && <div className="mt-2 max-w-md text-muted">{children}</div>}
      {action && <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div>}
    </div>
  );
}
