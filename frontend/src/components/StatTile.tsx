import type { LucideIcon } from "lucide-react";

interface StatTileProps {
  readonly icon: LucideIcon;
  readonly label: string;
  readonly value: string;
  readonly hint?: string;
}

export function StatTile({ icon: Icon, label, value, hint }: StatTileProps): JSX.Element {
  return (
    <div className="min-h-[92px] rounded-lg border border-[#e5e5e5] bg-[#fafafa] p-3">
      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#777777]">
        <Icon className="h-3.5 w-3.5 text-[#ff5500]" aria-hidden="true" />
        <span>{label}</span>
      </div>
      <div className="mt-3 text-2xl font-black leading-none text-[#111111]">{value}</div>
      {hint ? (
        <div className="mt-2 truncate text-xs text-[#8a8a8a]">{hint}</div>
      ) : null}
    </div>
  );
}
