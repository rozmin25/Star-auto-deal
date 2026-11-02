import type { Metadata } from "next";
import { HomepageForm } from "@/components/admin/SettingsForms";
import { requireAdminPage } from "@/lib/auth/guard";
import { getSettingsRow } from "@/server/queries/admin";
export const metadata: Metadata = { title: "Homepage settings" };

export default async function Page() {
  await requireAdminPage();
  const s = await getSettingsRow();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Homepage settings</h1>
      <HomepageForm v={{ headline: s?.homepageHeadline ?? "", subheadline: s?.homepageSubheadline ?? "", showSoldCars: s?.showSoldCars ?? true }} />
    </div>
  );
}
