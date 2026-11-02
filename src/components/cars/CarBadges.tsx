import type { Availability } from "@prisma/client";
import { cn } from "@/lib/utils";

const LABELS: Record<Availability, { text: string; cls: string }> = {
  AVAILABLE: { text: "Available", cls: "bg-emerald-700 text-white" },
  RESERVED: { text: "Reserved", cls: "bg-amber-500 text-black" },
  SOLD: { text: "SOLD", cls: "bg-fg text-white" },
};

export function CarBadges({ availability, isDemo, className }: { availability: Availability; isDemo: boolean; className?: string }) {
  const a = LABELS[availability];
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      <span className={cn("rounded px-2 py-1 text-xs font-semibold", a.cls)}>{a.text}</span>
      {isDemo && <span className="rounded bg-sky-700 px-2 py-1 text-xs font-semibold text-white">Demo</span>}
    </div>
  );
}
