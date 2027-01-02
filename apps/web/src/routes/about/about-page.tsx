import { PageBody, PageTitle } from "@/app/layout/hero.tsx";
import { USUAL_QUEUES_YEAR } from "@/features/rides/data/usual-queues.ts";
import { Section } from "@/shared/components/ui/layout.tsx";

const textLink = "rounded-sm text-accent underline underline-offset-4 outline-offset-0";

export function AboutScreen() {
  return (
    <>
      <PageTitle title="About" />
      <PageBody>
        <div className="grid gap-4 desk:grid-cols-2 desk:gap-6">
          <div className="grid content-start gap-4 desk:gap-6">
            <Section title="Not an official Disney product">
              <div className="space-y-3">
                <p>
                  Park Day Planner is an independent, personal project. It is not affiliated with,
                  endorsed by or sponsored by The Walt Disney Company or Disneyland Paris.
                </p>
                <p>
                  Park, ride and character names are trademarks of their owners, used only to
                  identify them.
                </p>
              </div>
            </Section>
            <Section title="Before you rely on it">
              <div className="space-y-3">
                <p>
                  What next? uses live queues, opening hours, show times and weather. It doesn't
                  know walking times or how busy restaurants are, and prices may have changed.
                </p>
                <p>
                  Height limits were looked up by hand, mostly from fan guides. Family friendly and
                  thrill ride labels are our own judgement. Always check times and safety rules with
                  the park.
                </p>
                <p>
                  Your trips, favourites and wish lists stay in this browser. Sign in and we can
                  also keep them in your account, in a private database with your name and email
                  address, so they follow you to other devices.
                </p>
                <p>
                  Deleting a trip removes it there too. Deleting your account, from the button at
                  the top, removes everything.
                </p>
              </div>
            </Section>
          </div>
          <Section title="Where it comes from">
            <div className="space-y-3">
              <p>
                <a href="https://www.themeparks.wiki/" className={textLink}>
                  Powered by ThemeParks.wiki
                </a>{" "}
                for live queues, park hours, show and parade times, and restaurant hours and
                closures. Not every place or attraction is in its list.
              </p>
              <p>
                Menus, season names and dates, and the Disney Village and hotel restaurants are
                typed in by hand. Each menu shows its date.
              </p>
              <p>
                How busy each park is on the Now screen is our own estimate, not a visitor count. It
                compares live queues with the same rides' average queues in {USUAL_QUEUES_YEAR}.{" "}
                <a href="https://queue-times.com/" className={textLink}>
                  Powered by Queue-Times.com
                </a>
                .
              </p>
              <p>
                <a href="https://open-meteo.com/" className={textLink}>
                  Weather data by Open-Meteo.com
                </a>
                , rounded and put in our own words, under{" "}
                <a href="https://creativecommons.org/licenses/by/4.0/" className={textLink}>
                  CC BY 4.0
                </a>
                . Until a trip is close enough for a forecast, the Trip screen shows the month's
                usual weather, from{" "}
                <a
                  href="https://www.data.gouv.fr/datasets/fiches-climatologiques"
                  className={textLink}
                >
                  Météo-France records
                </a>{" "}
                for Torcy, 1993 to 2020, under the{" "}
                <a
                  href="https://www.etalab.gouv.fr/licence-ouverte-open-licence/"
                  className={textLink}
                >
                  Licence Ouverte
                </a>
                .
              </p>
              <p>
                Your browser contacts ThemeParks.wiki and Open-Meteo directly, so they can see your
                internet address. Open-Meteo{" "}
                <a href="https://open-meteo.com/en/terms" className={textLink}>
                  keeps logs for up to 90 days
                </a>
                .
              </p>
            </div>
          </Section>
        </div>
      </PageBody>
    </>
  );
}
