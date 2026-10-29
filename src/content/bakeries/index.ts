import { businessSettingsSchema } from "@/lib/validation/schemas";
import { defaultSettings } from "./defaults";
import { littleOven } from "./little-oven";
import { roseAndCrumb } from "./rose-and-crumb";
import type { Bakery, BakeryInput, BakeryTheme } from "./types";

/**
 * Every bakery this codebase can build. Each deployment is ONE bakery, chosen
 * at build time with NEXT_PUBLIC_BAKERY_ID (default "little-oven"), so one
 * bakery's site never contains another bakery's data or WhatsApp number.
 *
 * Everything here is compiled into public JavaScript and HTML. Put only
 * information that is meant to be public on the website in these files.
 *
 * To add a bakery: copy a folder (e.g. little-oven), edit it, and list it below.
 */
const bakeries: BakeryInput[] = [littleOven, roseAndCrumb];

export const bakeryIds = bakeries.map((bakery) => bakery.id);

function defineBakery(input: BakeryInput): Bakery {
  const parsed = businessSettingsSchema.safeParse({ ...defaultSettings, ...input.settings });
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => `  - ${issue.path.join(".") || "settings"}: ${issue.message}`).join("\n");
    throw new Error(`Invalid settings for bakery "${input.id}" (src/content/bakeries/${input.id}):\n${issues}`);
  }
  for (const product of input.products) {
    if (!input.categories.some((category) => category.id === product.categoryId)) {
      throw new Error(`Bakery "${input.id}": product "${product.id}" uses unknown category "${product.categoryId}".`);
    }
  }
  return { ...input, settings: parsed.data };
}

function selectBakery(): Bakery {
  // Literal process.env access so Next.js inlines it at build time.
  const id = process.env.NEXT_PUBLIC_BAKERY_ID?.trim() || "little-oven";
  const input = bakeries.find((bakery) => bakery.id === id);
  if (!input) throw new Error(`Unknown NEXT_PUBLIC_BAKERY_ID "${id}". Available bakeries: ${bakeryIds.join(", ")}.`);
  return defineBakery(input);
}

/** The bakery this build is for. */
export const activeBakery: Bakery = selectBakery();

/** Validates every bakery (used by tests so a broken config fails before deployment). */
export function validateAllBakeries(): Bakery[] {
  return bakeries.map(defineBakery);
}

const SAFE_COLOR = /^#[0-9a-f]{3,8}$|^(rgb|hsl|oklch|oklab)\([\d\s.,%/-]+\)$/i;

/**
 * CSS custom properties for a bakery's colours, overriding the defaults in
 * globals.css. Shades are derived with color-mix, so components keep using the
 * same Tailwind classes (bg-forest, text-terracotta-deep, …) for every bakery.
 */
export function themeCss(theme: BakeryTheme | undefined): string {
  if (!theme) return "";
  const vars: string[] = [];
  const set = (name: string, value: string) => vars.push(`--color-${name}:${value}`);
  const mix = (color: string, percent: number, base: "white" | "black") => `color-mix(in oklab, ${color} ${percent}%, ${base})`;
  for (const [key, value] of Object.entries(theme)) {
    if (value !== undefined && !SAFE_COLOR.test(value)) throw new Error(`Theme colour "${key}" must be a hex, rgb(), hsl() or oklch() value.`);
  }
  if (theme.primary) {
    set("forest", theme.primary);
    set("forest-900", mix(theme.primary, 80, "black"));
  }
  if (theme.secondary) {
    set("sage", theme.secondary);
    set("sage-deep", mix(theme.secondary, 72, "black"));
    set("sage-50", mix(theme.secondary, 10, "white"));
    set("sage-100", mix(theme.secondary, 20, "white"));
    set("sage-200", mix(theme.secondary, 38, "white"));
  }
  if (theme.accent) {
    set("terracotta", theme.accent);
    set("terracotta-deep", mix(theme.accent, 82, "black"));
    set("terracotta-50", mix(theme.accent, 9, "white"));
    set("terracotta-100", mix(theme.accent, 22, "white"));
  }
  if (theme.background) set("ivory", theme.background);
  if (theme.surface) set("cream", theme.surface);
  if (theme.text) set("espresso", theme.text);
  return vars.length ? `:root{${vars.join(";")}}` : "";
}
