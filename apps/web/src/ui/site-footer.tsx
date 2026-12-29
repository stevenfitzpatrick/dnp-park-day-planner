import { Link } from "react-router";

export function SiteFooter() {
  return (
    <footer className="gutter border-line border-t pt-3 pb-28 text-muted text-sm desk:flex desk:flex-wrap desk:items-center desk:justify-between desk:gap-x-8 desk:py-4">
      <p>Unofficial fan project. Not affiliated with Disney.</p>
      <Link to="/about" className="inline-flex min-h-[44px] items-center text-accent underline">
        About this planner
      </Link>
    </footer>
  );
}
