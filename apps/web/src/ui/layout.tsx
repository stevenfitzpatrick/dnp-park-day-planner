import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function Stack({ children }: { children: ReactNode }) {
  return <div className="min-w-0 space-y-4 desk:space-y-6">{children}</div>;
}

export function Section({
  title,
  icon: Icon,
  action,
  roomy = false,
  children,
}: {
  title: string;
  icon?: LucideIcon;
  action?: ReactNode;
  roomy?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      className={`min-w-0 rounded-3xl border border-line bg-surface ${roomy ? "p-[20px] desk:p-[32px]" : "p-[16px] desk:p-[24px]"}`}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-3">
        <h2 tabIndex={-1} className="flex items-center gap-2 font-bold text-title text-xl">
          {Icon && <Icon aria-hidden="true" size={22} className="shrink-0" />}
          {title}
        </h2>
        {action && <div className="-my-2 -mr-2 shrink-0">{action}</div>}
      </div>
      {children}
    </section>
  );
}

export function Bar({ width }: { width: string }) {
  return <span className={`skeleton-bar ${width}`} />;
}

export function SplitList({ children }: { children: ReactNode }) {
  return (
    <div className="@container">
      <ul className="grid gap-x-3 @min-[15rem]:grid-cols-[1fr_fit-content(60%)]">{children}</ul>
    </div>
  );
}

export function SplitRow({
  aside,
  below,
  children,
}: {
  aside: ReactNode;
  below?: ReactNode;
  children: ReactNode;
}) {
  return (
    <li className="col-span-full grid grid-cols-subgrid items-start border-line border-t py-2.5 first:border-t-0">
      <div>{children}</div>
      <div className="@min-[15rem]:text-right">{aside}</div>
      {below && <div className="col-span-full pt-1.5">{below}</div>}
    </li>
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
