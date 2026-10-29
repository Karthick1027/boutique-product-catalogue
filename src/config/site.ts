/**
 * Site-wide settings that don't depend on the bakery. Each bakery's name,
 * branding, WhatsApp number, products and settings live in
 * src/content/bakeries/<bakery-id>.
 */

function readEnv(value: string | undefined): string {
  return value?.trim() ?? "";
}

/** Vercel sets this automatically for Next.js projects, e.g. "my-bakery.vercel.app". */
const vercelProductionHost = readEnv(process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL);

export const site = {
  /**
   * Domain used for canonical URLs and the sitemap, e.g.
   * https://the-little-oven.web.app. NEXT_PUBLIC_SITE_URL wins; on Vercel it
   * otherwise falls back to the project's production URL.
   */
  url: (
    readEnv(process.env.NEXT_PUBLIC_SITE_URL) ||
    (vercelProductionHost ? `https://${vercelProductionHost}` : "http://localhost:3000")
  ).replace(/\/$/, ""),
  /** Only "production" may be indexed by search engines. */
  isProduction: readEnv(process.env.NEXT_PUBLIC_SITE_ENV) === "production",
  locale: "en-IN",
  currency: "INR",
  /** Country calling code used when a customer types a 10-digit local number. */
  defaultCountryCode: "91",
  timeZone: "Asia/Kolkata",
} as const;
