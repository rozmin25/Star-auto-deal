import type { Metadata } from "next";
import { HoursForm } from "@/components/admin/SettingsForms";
import { requireAdminPage } from "@/lib/auth/guard";
import { parseHours } from "@/lib/site-parse";
import { getSettingsRow } from "@/server/queries/admin";
export const metadata: Metadata = { title: "Business hours" };

export default async function Page() {
  await requireAdminPage();
  const s = await getSettingsRow();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Business hours</h1>
      <HoursForm v={parseHours(s?.openingHours)} />
    </div>
  );
}
