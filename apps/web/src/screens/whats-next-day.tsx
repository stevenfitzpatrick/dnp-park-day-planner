import { Drama, FerrisWheel, Plus, Utensils, X } from "lucide-react";
import { useState } from "react";
import { restaurants, shows } from "../data/places.ts";
import { usualQueues } from "../data/usual-queues.ts";
import { Button, IconButton, SelectField, TimeField, ToggleChoice } from "../ui/controls.tsx";
import { Section } from "../ui/layout.tsx";

const entryKinds = [
  { id: "Ride", name: "Ride" },
  { id: "Food", name: "Meal" },
  { id: "Show", name: "Show or parade" },
] as const;
type EntryKind = (typeof entryKinds)[number]["id"];
export type Entry = { id: string; time: string; name: string; kind: EntryKind; booked?: boolean };

const icons = { Ride: FerrisWheel, Food: Utensils, Show: Drama };
const choices: Record<EntryKind, { id: string; name: string }[]> = {
  Ride: [...usualQueues.values()].map(({ name }) => ({ id: name, name })),
  Food: ["Café Hyperion", "Casey’s Corner", ...restaurants.map(({ name }) => name)].map((name) => ({
    id: name,
    name,
  })),
  Show: ["Parade", "Fireworks", ...shows.map(({ name }) => name)].map((name) => ({
    id: name,
    name,
  })),
};

export const exampleDay: Entry[] = [
  { id: "autopia", time: "10:20", name: "Autopia", kind: "Ride" },
  { id: "dinner", time: "18:30", name: "Dinner at Captain Jack’s", kind: "Food", booked: true },
];

export function DaySoFar({
  entries,
  onChange,
}: {
  entries: Entry[];
  onChange: (entries: Entry[]) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string>();
  const sorted = entries.toSorted((a, b) => a.time.localeCompare(b.time));
  return (
    <Section title="Your day (rough idea of the Trip page)">
      <ol>
        {sorted.map((entry) => {
          const Icon = icons[entry.kind];
          return (
            <li
              key={entry.id}
              className="relative flex gap-3 pb-3 before:absolute before:top-10 before:bottom-0 before:left-[18px] before:border-field before:border-l-4 before:border-dotted last:before:hidden"
            >
              <span className="grid size-[40px] shrink-0 place-items-center rounded-full bg-paper text-accent">
                <Icon aria-hidden="true" size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex min-h-[40px] items-center gap-3">
                  <b className="tabular-nums">{entry.time}</b>
                  <span className="min-w-0 flex-1 leading-snug">
                    {entry.name}
                    {entry.booked && <span className="block text-muted text-sm">Booked</span>}
                  </span>
                  <Button
                    variant="quiet"
                    onClick={() => setEditing(editing === entry.id ? undefined : entry.id)}
                  >
                    {editing === entry.id ? "Done" : "Edit"}
                    <span className="sr-only"> {entry.name}</span>
                  </Button>
                </div>
                {editing === entry.id && (
                  <div className="flex items-center gap-2">
                    <div className="flex-1">
                      <TimeField
                        label="Time"
                        value={entry.time}
                        onChange={(time) =>
                          time &&
                          onChange(entries.map((e) => (e.id === entry.id ? { ...e, time } : e)))
                        }
                      />
                    </div>
                    <IconButton
                      variant="onCard"
                      label={`Remove ${entry.name}`}
                      onPress={() => onChange(entries.filter(({ id }) => id !== entry.id))}
                    >
                      <X aria-hidden="true" size={20} />
                    </IconButton>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {adding ? (
        <AddEntry
          onAdd={(entry) => {
            onChange([...entries, entry]);
            setAdding(false);
          }}
          onCancel={() => setAdding(false)}
        />
      ) : (
        <Button onClick={() => setAdding(true)}>
          <Plus aria-hidden="true" size={20} /> Add to this day
        </Button>
      )}
    </Section>
  );
}

function AddEntry({ onAdd, onCancel }: { onAdd: (entry: Entry) => void; onCancel: () => void }) {
  const [kind, setKind] = useState<EntryKind>("Food");
  const [name, setName] = useState("Café Hyperion");
  const [time, setTime] = useState("12:30");
  return (
    <div className="space-y-2 border-line border-t pt-3">
      <ToggleChoice
        label="What did you do?"
        showLabel
        options={entryKinds}
        value={kind}
        onChange={(next) => {
          setKind(next);
          setName(choices[next][0]?.name ?? "");
        }}
      />
      <SelectField label="Which one?" value={name} options={choices[kind]} onChange={setName} />
      <TimeField label="Time" value={time} onChange={setTime} />
      <div className="flex gap-2">
        <Button
          variant="primary"
          onClick={() => time && onAdd({ id: `${kind}-${name}-${time}`, time, name, kind })}
        >
          Add
        </Button>
        <Button onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
}
