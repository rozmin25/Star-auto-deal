"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function NavLink({ href, children, exact }: { href: string; children: React.ReactNode; exact?: boolean }) {
  const path = usePathname();
  const active = exact ? path === href : path === href || path.startsWith(href + "/");
  return (
    <Link href={href} aria-current={active ? "page" : undefined}
      className={cn("block rounded px-3 py-2 text-sm hover:bg-subtle", active ? "bg-subtle font-semibold text-fg" : "text-fg-muted")}>
      {children}
    </Link>
  );
}
