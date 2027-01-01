import { Info } from "lucide-react";
import { DetailsPopover } from "@/shared/components/ui/popover.tsx";

const sourceLink =
  "-mx-2 inline-flex min-h-[44px] items-center rounded-lg px-2 text-accent underline underline-offset-4";

export function AboutTheWeather() {
  return (
    <DetailsPopover
      title="About this weather"
      align="end"
      triggerClass="grid size-[44px] place-items-center rounded-full text-accent hover:bg-paper"
      trigger={
        <>
          <Info aria-hidden="true" size={20} />
          <span className="sr-only">About this weather</span>
        </>
      }
    >
      <div className="space-y-2">
        <p>
          It covers the area around the resort. A forecast more than a week ahead is marked early,
          because it can still change a lot.
        </p>
        <p>
          Usual weather is the average for the month from 1993 to 2020. A rainy day there means at
          least 1&nbsp;mm of rain.
        </p>
        <div className="grid justify-items-start">
          <a href="https://open-meteo.com/" className={sourceLink}>
            Weather data by Open-Meteo.com
          </a>
          <a href="https://www.data.gouv.fr/datasets/fiches-climatologiques" className={sourceLink}>
            Averages from Météo-France
          </a>
        </div>
      </div>
    </DetailsPopover>
  );
}
