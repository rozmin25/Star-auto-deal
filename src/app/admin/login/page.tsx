import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Logo } from "@/components/site/Logo";
import { LoginForm } from "@/components/admin/LoginForm";
import { getCurrentUser } from "@/lib/auth/session";
import { getSiteInfo } from "@/lib/site";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/admin");
  const site = await getSiteInfo();
  return (
    <main className="grid min-h-screen place-items-center px-4">
      <div className="w-full max-w-sm rounded-lg border border-line bg-card p-6">
        <Logo name={site.name} size="lg" tagline={null} />
        <h1 className="mt-5 text-xl font-bold">Admin sign in</h1>
        <div className="mt-6"><LoginForm /></div>
      </div>
    </main>
  );
}
