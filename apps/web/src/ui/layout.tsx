import type { ReactNode } from "react";

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-[16px]">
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
