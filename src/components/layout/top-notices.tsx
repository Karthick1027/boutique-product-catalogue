import Link from "next/link";
import type { BusinessSettings, DataSource } from "@/types";

/** Owner announcement and, in demo mode, an unmissable "sample content" notice. */
export function TopNotices({ settings, source }: { settings: BusinessSettings; source: DataSource }) {
  const { announcement } = settings;
  const isInternal = announcement.linkUrl.startsWith("/");
  return (
    <>
      {source === "demo" && (
        <div className="bg-espresso px-safe py-2 text-center text-[0.8rem] leading-snug text-ivory sm:text-sm">
          <strong className="font-semibold">Preview mode:</strong> this menu shows sample products for demonstration — they are not
          real offerings.
        </div>
      )}
      {announcement.enabled && announcement.text && (
        <div className="bg-sage-100 px-safe py-2.5 text-center text-sm text-forest">
          <span>{announcement.text}</span>
          {announcement.linkUrl && announcement.linkLabel && (
            <>
              {" "}
              {isInternal ? (
                <Link href={announcement.linkUrl} className="font-semibold underline underline-offset-4">
                  {announcement.linkLabel}
                </Link>
              ) : (
                <a href={announcement.linkUrl} className="font-semibold underline underline-offset-4" rel="noopener noreferrer" target="_blank">
                  {announcement.linkLabel}
                </a>
              )}
            </>
          )}
        </div>
      )}
    </>
  );
}
