import type { LucideIcon } from "lucide-react";

export function RoundIcon({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="grid size-[32px] shrink-0 place-items-center rounded-full border border-line bg-paper text-muted">
      <Icon aria-hidden="true" size={18} />
    </span>
  );
}
