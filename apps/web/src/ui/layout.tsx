import type { ReactNode } from "react";

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-white p-4">
      <h2 className="mb-2 font-bold text-lg">{title}</h2>
      {children}
    </section>
  );
}

const tones = {
  good: "bg-green-50 text-good",
  warn: "bg-amber-50 text-warn",
  bad: "bg-red-50 text-bad",
  neutral: "bg-paper text-muted",
};

/** Always carries words: colour is never the only signal. */
export function Badge({ tone, children }: { tone: keyof typeof tones; children: ReactNode }) {
  return (
    <span className={`shrink-0 rounded-full px-2.5 py-1 font-semibold text-xs ${tones[tone]}`}>
      {children}
    </span>
  );
}
