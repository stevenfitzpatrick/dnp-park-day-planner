import { Link } from "react-router";

export function Brand() {
  return (
    <Link
      viewTransition
      to="/app"
      className="inline-flex min-h-[64px] items-center gap-2 font-bold text-lg focus-visible:outline-sun"
    >
      <img src="/favicon.svg" alt="" width={32} height={32} />
      <span className="brand-name">Park Day Planner</span>
    </Link>
  );
}
