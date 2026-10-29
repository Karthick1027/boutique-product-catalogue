import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type Tone = "info" | "success" | "warning" | "error";

const styles: Record<Tone, string> = {
  info: "border-sage-200 bg-sage-50 text-forest",
  success: "border-[#c5dccb] bg-success-50 text-success",
  warning: "border-[#ecd6a8] bg-warning-50 text-warning",
  error: "border-[#efc6c0] bg-danger-50 text-danger",
};

const icons = { info: Info, success: CircleCheck, warning: TriangleAlert, error: CircleAlert };

export function Alert({
  tone = "info",
  title,
  children,
  className,
  live,
}: {
  tone?: Tone;
  title?: ReactNode;
  children?: ReactNode;
  className?: string;
  /** Announce changes to screen readers. */
  live?: boolean;
}) {
  const Icon = icons[tone];
  return (
    <div
      className={cn("flex gap-3 rounded-xl border px-4 py-3 text-sm", styles[tone], className)}
      role={live ? (tone === "error" ? "alert" : "status") : undefined}
    >
      <Icon className="mt-0.5 size-4.5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 space-y-1 leading-relaxed">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className="text-espresso/85">{children}</div>}
      </div>
    </div>
  );
}
