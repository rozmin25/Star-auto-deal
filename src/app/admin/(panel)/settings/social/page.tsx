import type { Metadata } from "next";
import { SocialForm } from "@/components/admin/SettingsForms";
import { requireAdminPage } from "@/lib/auth/guard";
import { parseSocialLinks } from "@/lib/site-parse";
import { INSTAGRAM_URL } from "@/lib/config";
import { getSettingsRow } from "@/server/queries/admin";
export const metadata: Metadata = { title: "Social links" };

export default async function Page() {
  await requireAdminPage();
  const s = await getSettingsRow();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Social links</h1>
      <SocialForm v={{ instagramUrl: s?.instagramUrl ?? INSTAGRAM_URL, links: parseSocialLinks(s?.socialLinks) }} />
    </div>
  );
}
