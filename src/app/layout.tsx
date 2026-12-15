import type { CSSProperties, ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { FirebaseAnalytics } from "@/components/layout/firebase-analytics";
import { site } from "@/config/site";
import "./globals.css";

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
    <html lang={site.locale} style={theme as CSSProperties}>
      <body className="flex min-h-screen flex-col">
        {children}
        {process.env.NODE_ENV === "production" && site.isProduction && <FirebaseAnalytics />}
      </body>
    </html>
  );
}
