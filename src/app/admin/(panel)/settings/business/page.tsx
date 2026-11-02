import type { Metadata } from "next";
import { BusinessForm } from "@/components/admin/SettingsForms";
import { requireAdminPage } from "@/lib/auth/guard";
import { clean } from "@/lib/site-parse";
import { getSettingsRow } from "@/server/queries/admin";
export const metadata: Metadata = { title: "Business information" };

export default async function Page() {
  await requireAdminPage();
  const s = await getSettingsRow();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Business information</h1>
      <BusinessForm v={{ businessName: s?.businessName ?? "Star Auto Deal", address: clean(s?.address) ?? "", mapsUrl: s?.mapsUrl ?? "" }} />
    </div>
  );
}
