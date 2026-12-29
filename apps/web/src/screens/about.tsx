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
                This demo uses made-up data. It is not live, and your changes are saved only in this
                browser.
              </p>
              <p>Always check times and safety rules with the park.</p>
            </div>
          </Section>
        </div>
      </PageBody>
    </>
  );
}
