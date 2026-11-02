import { cn } from "@/lib/utils";

const SIZES = {
  sm: { mark: "h-8 w-8", name: "text-sm", tag: "text-[9px]", gap: "gap-2" },
  md: { mark: "h-10 w-10", name: "text-base sm:text-lg", tag: "text-[10px]", gap: "gap-2.5" },
  lg: { mark: "h-14 w-14", name: "text-2xl", tag: "text-xs", gap: "gap-3" },
} as const;

// Minimal champagne-gold star mark for the premium-modern brand identity.
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={cn("shrink-0", className)} fill="none">
      <path d="M24 4.5 29.1 18l14.4.7-11.2 9.1 3.8 14-12.1-7.8-12.1 7.8 3.8-14L4.5 18.7 18.9 18 24 4.5Z" stroke="#B8955B" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M7 45h34" stroke="#B8955B" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

// The business name remains connected to the admin business settings.
export function Logo({ name, tagline = "PRE-OWNED CARS", size = "md", className }: { name: string; tagline?: string | null; size?: keyof typeof SIZES; className?: string }) {
  const s = SIZES[size];
  return (
    <span className={cn("inline-flex min-w-0 items-center", s.gap, className)}>
      <LogoMark className={s.mark} />
      <span className="flex min-w-0 flex-col justify-center">
        <span className={cn("truncate font-extrabold uppercase tracking-[0.12em] text-fg", s.name, "leading-none sm:leading-none")}>{name}</span>
        {tagline && <span className={cn("mt-1.5 truncate font-semibold uppercase tracking-[0.24em] text-accent-text", s.tag, "leading-none")}>{tagline}</span>}
      </span>
    </span>
  );
}
