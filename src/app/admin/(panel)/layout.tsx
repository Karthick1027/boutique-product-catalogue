import { AdminShell } from "@/components/admin/admin-shell";
import { brand } from "@/config/site";

export default function AdminPanelLayout({ children }: LayoutProps<"/admin">) {
  return <AdminShell bakeryName={brand.name}>{children}</AdminShell>;
}
