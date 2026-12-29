import type { ReactNode } from "react";

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="space-y-4 desk:space-y-2">
      <h1 className="font-bold text-2xl desk:text-4xl">{title}</h1>
      {children && <p className="max-w-prose text-muted">{children}</p>}
    </div>
  );
}

/** Cards that belong together: a stack on a phone, and one column of the page on a desktop. */
export function Stack({ children }: { children: ReactNode }) {
  return <div className="min-w-0 space-y-4 desk:space-y-6">{children}</div>;
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-2xl border border-line bg-surface p-[16px] desk:p-[24px]">
      <h2 className="mb-2 font-bold text-lg">{title}</h2>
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
