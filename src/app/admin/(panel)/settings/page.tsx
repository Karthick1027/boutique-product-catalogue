import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLoading, AdminPageHeader } from "@/components/admin/admin-page";
import { SettingsForm } from "@/components/admin/settings-form";
import { getAdminSettings } from "@/lib/data/admin";

export const metadata: Metadata = { title: "Settings" };

export default function AdminSettingsPage() {
  return (
    <>
      <AdminPageHeader title="Business settings" description="Contact details, ordering rules and the content shown on your storefront." />
      <Suspense fallback={<AdminLoading label="Loading settings…" />}>
        <SettingsContent />
      </Suspense>
    </>
  );
}

async function SettingsContent() {
  const { settings, saved } = await getAdminSettings();
  return <SettingsForm settings={settings} saved={saved} />;
}
