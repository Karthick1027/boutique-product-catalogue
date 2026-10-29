import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { TopNotices } from "@/components/layout/top-notices";
import { getCatalog, getSettings } from "@/lib/data/catalog";

export default async function StoreLayout({ children }: LayoutProps<"/">) {
  const [settings, catalog] = await Promise.all([getSettings(), getCatalog()]);
  return (
    <>
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-forest px-5 py-3 text-ivory focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <TopNotices settings={settings} source={catalog.source} />
      <SiteHeader settings={settings} />
      <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>
      <SiteFooter settings={settings} source={catalog.source} />
    </>
  );
}
