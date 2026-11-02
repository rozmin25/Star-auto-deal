import type { Metadata } from "next";
import { ContactForm } from "@/components/admin/SettingsForms";
import { requireAdminPage } from "@/lib/auth/guard";
import { clean, realNumber } from "@/lib/site-parse";
import { getSettingsRow } from "@/server/queries/admin";
export const metadata: Metadata = { title: "Contact information" };

export default async function Page() {
  await requireAdminPage();
  const s = await getSettingsRow();
  // Seed placeholders are shown as empty fields so they are replaced with real details.
  const email = clean(s?.email) && !/example\.com$/i.test(s?.email ?? "") ? s!.email : "";
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Contact information</h1>
      <ContactForm v={{ phone: realNumber(s?.phone) ?? "", whatsapp: realNumber(s?.whatsapp) ?? "", email }} />
    </div>
  );
}
