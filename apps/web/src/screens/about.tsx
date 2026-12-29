import { PageBody, PageTitle } from "../ui/hero.tsx";
import { Section } from "../ui/layout.tsx";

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
                Queues, park hours, show times and walking times are made up for now, not live. Your
                trip details are saved only in this browser and are never sent anywhere.
              </p>
              <p>Always check times and safety rules with the park.</p>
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
