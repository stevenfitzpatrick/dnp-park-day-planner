import { useState } from "react";
import { becomeVisitor } from "../test-visitors/become-visitor.ts";
import { type Moment, visitors } from "../test-visitors/visitors.ts";
import { Button } from "../ui/controls.tsx";
import { PageBody, PageTitle } from "../ui/hero.tsx";
import { Section } from "../ui/layout.tsx";

type Progress = { momentId: string; hasFailed: boolean };

const messageFor = ({ hasFailed }: Progress) =>
  hasFailed
    ? "That didn't work. Is this page open on localhost, with pnpm dev running?"
    : "Setting up…";

export function TestVisitorsScreen() {
  const [progress, setProgress] = useState<Progress | null>(null);

  const start = async (moment: Moment, visitorName: string) => {
    if (progress && !progress.hasFailed) return;
    setProgress({ momentId: moment.id, hasFailed: false });
    try {
      await becomeVisitor(moment, visitorName, new Date().toISOString());
    } catch {
      setProgress({ momentId: moment.id, hasFailed: true });
    }
  };

  return (
    <>
      <PageTitle title="Test visitors">
        Made-up people to test with. Only on a copy running on your own computer.
      </PageTitle>
      <PageBody>
        <p>
          Starting as someone signs you out and clears what this browser has saved at this address.
          The visitor starts from fresh every time. To be yourself again, sign out and sign in with
          Google.
        </p>
        <div className="grid items-start gap-4 desk:grid-cols-2 desk:gap-6 desk:xl:grid-cols-3">
          {visitors.map(({ name, about, moments }) => (
            <Section key={name} title={name}>
              <p>{about}</p>
              <ul>
                {moments.map((moment) => (
                  <li key={moment.id} className="border-line border-t py-3 first:mt-3 last:pb-0">
                    <h3 className="font-semibold">{moment.name}</h3>
                    <p className="mt-1 mb-3">{moment.about}</p>
                    <Button onClick={() => void start(moment, name)}>
                      Start
                      <span className="sr-only">
                        {" "}
                        as {name}, {moment.name}
                      </span>
                    </Button>
                    <p role="status">{progress?.momentId === moment.id && messageFor(progress)}</p>
                  </li>
                ))}
              </ul>
            </Section>
          ))}
        </div>
      </PageBody>
    </>
  );
}
