"use client";

import { Minus, Plus } from "lucide-react";
import { MAX_QUANTITY } from "@/lib/validation/schemas";
import { cn } from "@/lib/cn";

type QuantityStepperProps = {
  value: number;
  onChange: (value: number) => void;
  label: string;
  min?: number;
  max?: number;
  size?: "sm" | "md";
  disabled?: boolean;
};

export function QuantityStepper({ value, onChange, label, min = 1, max = MAX_QUANTITY, size = "md", disabled }: QuantityStepperProps) {
  const buttonClass = cn(
    "inline-flex items-center justify-center rounded-full text-espresso transition-colors hover:bg-sage-50 disabled:opacity-40 disabled:hover:bg-transparent",
    size === "sm" ? "size-10" : "size-11",
  );
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex items-center rounded-full border border-line-strong bg-surface p-0.5"
    >
      <button
        type="button"
        className={buttonClass}
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={disabled || value <= min}
        aria-label="Decrease quantity"
      >
        <Minus className="size-4" aria-hidden="true" />
      </button>
      <output className="min-w-8 text-center text-base font-semibold tabular-nums" aria-live="polite" aria-label={`Quantity ${value}`}>
        {value}
      </output>
      <button
        type="button"
        className={buttonClass}
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={disabled || value >= max}
        aria-label="Increase quantity"
      >
        <Plus className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
