import { Link } from "react-router";
import { Button } from "./controls.tsx";
import { HomeScreenButton } from "./home-screen-button.tsx";

const credits = [
  { href: "https://www.themeparks.wiki/", text: "Powered by ThemeParks.wiki" },
  { href: "https://queue-times.com/", text: "Powered by Queue-Times.com" },
];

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
        <div className="flex flex-wrap gap-x-4">
          {credits.map(({ href, text }) => (
            <a
              key={href}
              href={href}
              className="inline-flex min-h-[44px] items-center underline underline-offset-4"
            >
              {text}
            </a>
          ))}
        </div>
      </div>
      <div className="-mx-[12px] flex flex-wrap items-center">
        <Link
          to="/about"
          viewTransition
          className="inline-flex min-h-[44px] items-center px-[12px] text-accent underline underline-offset-4"
        >
          About this planner
        </Link>
        <HomeScreenButton />
        <div className="motion-reduce:hidden">
          <Button variant="quiet" onClick={onToggleStars}>
            {starsPaused ? "Play animations" : "Pause animations"}
          </Button>
        </div>
      </div>
    </footer>
  );
}
