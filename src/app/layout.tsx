import type { Metadata, Viewport } from "next";
import { DM_Sans, Fraunces } from "next/font/google";
import { site } from "@/config/site";
import { activeBakery, themeCss } from "@/content/bakeries";
import { getSettings } from "@/lib/data/catalog";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  display: "swap",
  axes: ["opsz", "SOFT"],
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  display: "swap",
});

const { brand } = activeBakery;
const bakeryTheme = themeCss(activeBakery.theme);

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  const name = settings.bakeryName;
  return {
    metadataBase: new URL(site.url),
    title: { default: `${name} — ${settings.tagline || brand.tagline}`, template: `%s · ${name}` },
    description: brand.description,
    applicationName: name,
    icons: { icon: settings.logoUrl || "/images/bakery-icon.svg" },
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      siteName: name,
      locale: "en_IN",
      title: name,
      description: brand.description,
      url: "/",
    },
    twitter: { card: "summary_large_image", title: name, description: brand.description },
    // Only the production deployment may be indexed.
    robots: site.isProduction ? { index: true, follow: true } : { index: false, follow: false },
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = {
  themeColor: activeBakery.theme?.background ?? "#FAF6EF",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${fraunces.variable} ${dmSans.variable} h-full`}>
      <head>
        {/* The bakery's colours (validated values only), overriding the defaults in globals.css. */}
        {bakeryTheme ? <style>{bakeryTheme}</style> : null}
      </head>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
