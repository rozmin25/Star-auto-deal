import type { Metadata } from "next";
import { PasswordForm } from "@/components/admin/SettingsForms";
import { requireAdminPage } from "@/lib/auth/guard";
export const metadata: Metadata = { title: "Change password" };

export default async function Page() {
  await requireAdminPage();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Change password</h1>
      <PasswordForm />
    </div>
  );
}
