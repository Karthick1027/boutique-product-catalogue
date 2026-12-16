"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Side sheet on the native <dialog> element (focus trap, Escape, inert background). */
export function Drawer({
  open,
  onClose,
  title,
  closeLabel = "Close menu",
  side = "right",
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  closeLabel?: string;
  side?: "left" | "right";
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
      className={cn(
        "drawer fixed inset-y-0 m-0 h-dvh max-h-none w-[min(23rem,88vw)] max-w-none bg-transparent p-0 backdrop:bg-espresso/55",
        side === "right" ? "left-auto right-0" : "left-0 right-auto",
      )}
      data-side={side}
    >
      {open && (
        <div className="flex h-full flex-col bg-ivory">
          <div className="flex items-center justify-between border-b border-line bg-surface px-5 py-3">
            <h2 id={titleId} className="text-2xl text-forest">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="-mr-2 inline-flex size-11 items-center justify-center rounded-full text-muted hover:bg-sage-50 hover:text-espresso"
              aria-label={closeLabel}
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-safe">{children}</div>
        </div>
      )}
    </dialog>
  );
}
