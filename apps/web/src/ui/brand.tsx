import { Link } from "react-router";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      viewTransition
      to="/app"
      className={`inline-flex ${compact ? "min-h-[44px] desk:min-h-[64px]" : "min-h-[64px]"} -ml-2 items-center gap-2 rounded-xl px-2 font-bold text-lg focus-visible:outline-sun`}
    >
      <img src="/favicon.svg" alt="" width={32} height={32} />
      <span className="brand-name">Park Day Planner</span>
    </Link>
  );
}
