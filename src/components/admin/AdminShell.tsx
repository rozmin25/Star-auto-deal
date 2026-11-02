import Link from "next/link";
import { Logo } from "@/components/site/Logo";
import { NavLink } from "@/components/admin/NavLink";
import { logoutAction } from "@/server/actions/auth";

const SECTIONS: { title: string; links: { href: string; label: string; exact?: boolean }[] }[] = [
  { title: "", links: [{ href: "/admin", label: "Dashboard", exact: true }] },
  { title: "Inventory", links: [{ href: "/admin/cars", label: "All cars", exact: true }, { href: "/admin/cars/new", label: "Add car" }] },
  {
    title: "Enquiries",
    links: [
      { href: "/admin/enquiries", label: "All", exact: true }, { href: "/admin/enquiries?status=NEW", label: "New", exact: true },
      { href: "/admin/enquiries?status=CONTACTED", label: "Contacted", exact: true }, { href: "/admin/enquiries?status=FOLLOW_UP", label: "Follow-up", exact: true },
      { href: "/admin/enquiries?status=CLOSED", label: "Closed", exact: true },
    ],
  },
  {
    title: "Website",
    links: [
      { href: "/admin/settings/homepage", label: "Homepage settings" }, { href: "/admin/settings/business", label: "Business information" },
      { href: "/admin/settings/contact", label: "Contact information" }, { href: "/admin/settings/social", label: "Social links" },
      { href: "/admin/settings/hours", label: "Business hours" }, { href: "/admin/faqs", label: "FAQs" },
    ],
  },
  { title: "Account", links: [{ href: "/admin/account", label: "Change password" }] },
];

function Nav({ userName }: { userName: string }) {
  return (
    <nav aria-label="Admin" className="space-y-5">
      {SECTIONS.map((s) => (
        <div key={s.title || "top"}>
          {s.title && <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-fg-subtle">{s.title}</p>}
          <ul className="space-y-0.5">
            {s.links.map((l) => <li key={l.href}><NavLink href={l.href} exact={l.exact}>{l.label}</NavLink></li>)}
          </ul>
        </div>
      ))}
      <div className="border-t border-line pt-4">
        <p className="px-3 pb-2 text-xs text-fg-subtle">Signed in as {userName}</p>
        <form action={logoutAction}>
          <button type="submit" className="block min-h-11 w-full rounded px-3 py-2 text-left text-sm text-fg-muted hover:bg-subtle">Log out</button>
        </form>
      </div>
    </nav>
  );
}

export function AdminShell({ userName, children }: { userName: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen md:grid md:grid-cols-[16rem_1fr]">
      <aside className="hidden border-r border-line bg-card p-4 md:block">
        <Link href="/admin" className="mb-6 flex px-3"><Logo name="Admin" size="sm" tagline={null} /></Link>
        <Nav userName={userName} />
        <Link href="/" target="_blank" className="mt-6 block px-3 text-sm text-fg-subtle underline hover:text-fg">View website</Link>
      </aside>
      <div>
        <details className="border-b border-line bg-card md:hidden">
          <summary className="flex min-h-14 cursor-pointer items-center justify-between px-4 font-semibold">
            <Logo name="Admin" size="sm" tagline={null} /><span className="text-sm text-fg-subtle">Menu</span>
          </summary>
          <div className="px-2 pb-4"><Nav userName={userName} /></div>
        </details>
        <main className="mx-auto max-w-5xl p-4 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
