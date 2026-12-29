import { Link } from "react-router";
import { Button } from "./controls.tsx";

export function SiteFooter({
  starsPaused,
  onToggleStars,
}: {
  starsPaused: boolean;
  onToggleStars: () => void;
}) {
  return (
    <footer className="gutter border-line border-t pt-3 pb-28 text-muted text-sm desk:flex desk:flex-wrap desk:items-center desk:justify-between desk:gap-x-8 desk:py-4">
      <div>
        <p>Unofficial fan project. Not affiliated with Disney.</p>
        <a
          href="https://www.themeparks.wiki/"
          className="inline-flex min-h-[44px] items-center underline underline-offset-4"
        >
          Powered by ThemeParks.wiki
        </a>
      </div>
      <div className="-mx-[12px] flex flex-wrap items-center">
        <Link
          to="/about"
          viewTransition
          className="inline-flex min-h-[44px] items-center px-[12px] text-accent underline underline-offset-4"
        >
          About this planner
        </Link>
        <div className="motion-reduce:hidden">
          <Button variant="quiet" onClick={onToggleStars}>
            {starsPaused ? "Play the stars" : "Pause the stars"}
          </Button>
        </div>
      </div>
    </footer>
  );
}
