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
          <Section title="Not an official Disney product">
            <div className="space-y-3">
              <p>
                Park Day Planner is an independent, personal project. It is not affiliated with,
                endorsed by or sponsored by The Walt Disney Company or Disneyland Paris.
              </p>
              <p>
                Park, ride and character names are trademarks of their owners, used only to identify
                them.
              </p>
            </div>
          </Section>
          <Section title="Before you rely on it">
            <div className="space-y-3">
              <p>
                What next? picks from the live queues, park hours, show times, restaurant hours and
                weather. It has no walking times, and it can't see how busy restaurants are. Prices
                come from menus we looked up by hand, so they may have changed.
              </p>
              <p>
                Your trip details stay in this browser, unless you sign in and save a trip to your
                account. Then we keep it in a private database, with your name and email address.
                Deleting the trip removes it from there too.
              </p>
              <p>
                Your favourite rides stay in this browser too. While you're signed in, we also keep
                them with your account, so they follow you to your other devices.
              </p>
              <p>
                You can delete your account from the account button at the top. That removes your
                name, email address, saved trips and favourites from our database.
              </p>
              <p>
                We looked up the height limits by hand and mostly from fan guides, because Disney's
                own ride pages could not be read. Whether a ride is family friendly or a thrill ride
                is our own judgement.
              </p>
              <p>Always check times and safety rules with the park.</p>
            </div>
          </Section>
          <Section title="Stardust, the AI planner">
            <div className="space-y-3">
              <p>
                Stardust is an AI, so it can be wrong. It may only use what our planner finds in the
                live information. When it says a number or a ride that the planner didn't give, we
                show the planner's own answer instead.
              </p>
              <p>
                What you type goes through Vercel's AI Gateway to Anthropic, which runs the AI
                model, so leave out names and private details. Your plans for today and the ideas
                the planner found go with it. We leave out anything you named yourself, and never
                add people's names, ages or heights, or your trip dates.
              </p>
              <p>
                We don't keep your chat. It is gone when you reload the page or sign out. To see
                what Stardust costs, we record how long each answer took and which lookups it made,
                in Langfuse. That record doesn't say who asked or what was said.
              </p>
            </div>
          </Section>
          <Section title="What is live">
            <div className="space-y-3">
              <p>
                The Paris time and the weather in the header are live, and the weather in the castle
                picture follows it. The weather is for the area around the resort. The Trip screen
                has a forecast for each day of your trip once it is close enough, and the usual
                weather for the month until then. The next parade and show in the header are today's
                published times, and can still change. The queue times on the Rides screen are live
                too, with each ride's planned closing time, and so are the park hours, show times
                and countdowns on the Now and Today screens. The Today screen also has each
                restaurant's planned opening hours, with live refurbishments and closures.
              </p>
              <p>
                How busy each park is on the Now screen is our own estimate, not a visitor count. We
                add up the live queues and compare them with those rides' average queues in{" "}
                {USUAL_QUEUES_YEAR}, which we looked up on Queue-Times.com. Big rides are thrill
                rides and those that usually have the longest queues. Under Closed right now we list
                rides that have stopped or have not opened in the last week, and big rides closed
                for longer.{" "}
                <a href="https://queue-times.com/" className={textLink}>
                  Powered by Queue-Times.com
                </a>
                .
              </p>
              <p>
                <a href="https://www.themeparks.wiki/" className={textLink}>
                  Powered by ThemeParks.wiki
                </a>
                , which supplies the queue, park, restaurant, ride closing, parade and show times.
                We leave out playgrounds, walk-throughs, the shooting gallery, character meets and
                reserved viewing areas, and shorten some ride and restaurant names. The feed does
                not say which land a restaurant is in or what type it is, so we added those from fan
                guides. Disney Village and the hotels are not in the feed at all: we typed in their
                restaurants from fan guides on 30 December 2026, without opening hours. The menus
                are typed in too, in our own words, from the restaurants' own published menus, and
                each one shows its date. We leave out Christmas dishes, and found no official menu
                for the two food trucks, Annette's Diner, McDonald's, La Forêt Secrète or the
                Starbucks in two of the hotels. Show names link to their official pages where we
                found one.
              </p>
              <p>
                The season names and dates are typed in from Disney's own pages. When no end date
                has been announced, we show only the name.
              </p>
              <p>
                <a href="https://open-meteo.com/" className={textLink}>
                  Weather data by Open-Meteo.com
                </a>
                , used under{" "}
                <a href="https://creativecommons.org/licenses/by/4.0/" className={textLink}>
                  CC BY 4.0
                </a>
                . We round the temperature and put the conditions in our own words.
              </p>
              <p>
                The usual weather on the Trip screen is worked out from the{" "}
                <a
                  href="https://www.data.gouv.fr/datasets/fiches-climatologiques"
                  className={textLink}
                >
                  Météo-France climate records
                </a>{" "}
                for Torcy, a town near the resort, from 1993 to 2020. They are used under the{" "}
                <a
                  href="https://www.etalab.gouv.fr/licence-ouverte-open-licence/"
                  className={textLink}
                >
                  Licence Ouverte
                </a>
                .
              </p>
              <p>
                Your browser gets the weather straight from Open-Meteo, which can see your internet
                address and{" "}
                <a href="https://open-meteo.com/en/terms" className={textLink}>
                  keeps logs for up to 90 days
                </a>
                . It gets the queue, park, restaurant, ride closing, parade and show times straight
                from ThemeParks.wiki, which can see your internet address too. Neither is told
                anything about your trip.
              </p>
            </div>
          </Section>
          <Section title="What we count">
            <div className="space-y-3">
              <p>
                We use Vercel Web Analytics to see how many people visit. It records the page, the
                site you came from, your rough location, and your device and browser.
              </p>
              <p>It uses no cookies and never sees your trip details.</p>
            </div>
          </Section>
        </div>
      </PageBody>
    </>
  );
}
