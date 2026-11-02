"use client";
import Link from "next/link";
import { useState } from "react";

type NavItem = { href: string; label: string; external?: boolean };

export function MobileNav({ links, actions }: { links: NavItem[]; actions: NavItem[] }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <div className="md:hidden">
      <button
        type="button" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen((o) => !o)}
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded border border-line-strong px-3 text-sm"
      >
        {open ? "Close" : "Menu"}
      </button>
      {open && (
        <nav id="mobile-nav" aria-label="Main" className="absolute inset-x-0 top-full z-40 border-b border-line bg-card">
          <ul className="mx-auto max-w-7xl px-4 py-2">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} onClick={close} className="block py-3 text-base">{l.label}</Link>
              </li>
            ))}
            {actions.map((a) => (
              <li key={a.href} className="py-2">
                <a
                  href={a.href} onClick={close}
                  {...(a.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="flex min-h-11 items-center justify-center rounded bg-accent px-4 font-semibold text-white"
                >
                  {a.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
