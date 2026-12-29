import { Link } from "react-router";

export function SiteFooter() {
  return (
    <footer className="border-line border-t px-[16px] pt-3 pb-28 text-muted text-sm">
      <p>Unofficial fan project. Not affiliated with Disney.</p>
      <Link to="/about" className="inline-flex min-h-[44px] items-center text-accent underline">
        About this planner
      </Link>
    </footer>
  );
}
