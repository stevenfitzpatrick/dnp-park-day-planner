import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export const row =
  "flex flex-wrap items-center justify-between gap-x-3 border-line border-t py-2.5 first:border-t-0 [&>:last-child]:ml-auto";

/** Cards that belong together: a stack on a phone, and one column of the page on a desktop. */
export function Stack({ children }: { children: ReactNode }) {
  return <div className="min-w-0 space-y-4 desk:space-y-6">{children}</div>;
}

export function Section({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon?: LucideIcon;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-3xl border border-line bg-surface p-[16px] desk:p-[24px]">
      <h2 className="mb-2 flex items-center gap-2 font-bold text-title text-xl">
        {Icon && <Icon aria-hidden="true" size={22} className="shrink-0" />}
        {title}
      </h2>
      {children}
    </section>
  );
}

const tones = {
  good: "bg-good-soft text-good",
  warn: "bg-warn-soft text-warn",
  bad: "bg-bad-soft text-bad",
  neutral: "bg-paper text-muted",
};

/** Always carries words: colour is never the only signal. */
export function Badge({ tone, children }: { tone: keyof typeof tones; children: ReactNode }) {
  return (
    <span className={`rounded-full px-2.5 py-1 font-semibold text-xs ${tones[tone]}`}>
      {children}
    </span>
  );
}
