import { Link } from "react-router";
import { Button } from "./controls.tsx";

const creditLink = "text-accent underline underline-offset-4";

function WeatherCredit() {
  return (
    <p>
      <a href="https://open-meteo.com/" className={creditLink}>
        Weather data by Open-Meteo.com
      </a>
      , used under{" "}
      <a href="https://creativecommons.org/licenses/by/4.0/" className={creditLink}>
        CC BY 4.0
      </a>
      .
    </p>
  );
}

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
        <WeatherCredit />
      </div>
      <div className="-mx-[12px] flex flex-wrap items-center">
        <Link
          to="/about"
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
