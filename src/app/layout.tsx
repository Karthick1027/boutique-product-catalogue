import type { CSSProperties, ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { FirebaseAnalytics } from "@/components/layout/firebase-analytics";
import { site } from "@/config/site";
import "./globals.css";

const geist = localFont({
  src: "./fonts/geist-latin.woff2",
  variable: "--font-geist",
  weight: "100 900",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.name, template: "%s | " + site.name },
  description: site.description,
  applicationName: site.name,
  icons: { icon: site.favicon },
  openGraph: {
    type: "website",
    siteName: site.name,
    title: site.name,
    description: site.description,
    images: [{ url: site.hero.image, alt: site.hero.imageAlt }],
  },
  twitter: { card: "summary_large_image" },
  robots: { index: site.isProduction, follow: site.isProduction },
};

export const viewport: Viewport = { themeColor: site.theme.background };

export default function RootLayout({ children }: { children: ReactNode }) {
  const theme = Object.fromEntries(Object.entries(site.theme).map(([name, value]) => ["--brand-" + name, value]));

  return (
    <html lang={site.locale} className={geist.variable} style={theme as CSSProperties}>
      <body className="flex min-h-screen flex-col">
        {children}
        {process.env.NODE_ENV === "production" && site.isProduction && site.analyticsEnabled && <FirebaseAnalytics />}
      </body>
    </html>
  );
}
