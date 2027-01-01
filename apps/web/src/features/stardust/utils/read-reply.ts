import { CARD_MARK, CHOICE_MARK, type Idea, type StardustMessage } from "@planner/stardust";
import { rideNames } from "@/services/themeparks/catalog/ride-facts.ts";
import { isToolPart } from "./tool-part.ts";

export type Reply = {
  text: string;
  ideas: Idea[];
  choices: string[];
  lookedAt: string[];
  /** False when it says a number or names a ride that nothing in the chat backs up. */
  isSupported: boolean;
};

const lookedAt = {
  "tool-whatsNext": "Asked the planner",
  "tool-findRides": "Compared rides",
  "tool-checkRide": "Checked the ride",
  "tool-findFood": "Found food",
  "tool-findShows": "Checked show times",
  "tool-seeDay": "Read your day",
};

const NUMBER = /\d+(?:[.:,]\d+)*/g;
const MOST_CARDS = 2;
const MOST_CHOICES = 4;

const plain = (text: string) => text.replaceAll("’", "'").toLowerCase();

const allRides = [...rideNames.values()].map(plain);

const textIn = ({ parts }: StardustMessage) =>
  parts.flatMap((part) => (part.type === "text" ? [part.text] : [])).join("\n");

const outputsIn = ({ parts }: StardustMessage) =>
  parts.flatMap((part) =>
    isToolPart(part) && part.state === "output-available" ? [part.output] : [],
  );

const ideasIn = (message: StardustMessage) =>
  outputsIn(message).flatMap((output) => ("ideas" in output ? output.ideas : []));

const factsIn = (message: StardustMessage) =>
  JSON.stringify(outputsIn(message), (key, value) =>
    ["id", "placeId", "startsAt"].includes(key) ? undefined : value,
  );

function isBackedUp(text: string, facts: string): boolean {
  const said = plain(text);
  const known = plain(facts);
  const numbers = new Set(known.match(NUMBER));
  return (
    (said.match(NUMBER) ?? []).every((number) => numbers.has(number)) &&
    allRides.every((ride) => !said.includes(ride) || known.includes(ride))
  );
}

const EMERGENCY_NUMBER = "112";

const isMarked = (line: string) =>
  line !== "" &&
  [CARD_MARK, CHOICE_MARK].some((mark) => line.startsWith(mark) || mark.startsWith(line));

/** "15" may still become "15:30", so a number waits until what follows it has arrived. */
const withoutHalfANumber = (text: string) => text.replace(/\S*\d\S*$/, "");

/** Splits an answer into its words, cards and choices, and checks it against the planner's facts. */
export function readReply(message: StardustMessage, before: StardustMessage[]): Reply {
  const chat = [...before, message];
  const words = textIn(message);
  const isArriving = message.metadata?.endedBy === "started";
  const lines = (isArriving ? withoutHalfANumber(words) : words)
    .split("\n")
    .map((line) => line.trim());
  const after = (mark: string) =>
    lines.flatMap((line) => (line.startsWith(mark) ? [line.slice(mark.length).trim()] : []));
  const text = lines
    .filter((line) => !isMarked(line))
    .join("\n")
    .trim();
  const choices = after(CHOICE_MARK).filter(Boolean).slice(0, MOST_CHOICES);
  const offered = new Map(chat.flatMap(ideasIn).map((idea) => [idea.id, idea]));
  const facts = [
    EMERGENCY_NUMBER,
    ...chat.map(factsIn),
    ...before.filter(({ role }) => role === "user").map(textIn),
  ].join("\n");
  return {
    text,
    ideas: [...new Set(after(CARD_MARK))]
      .flatMap((id) => offered.get(id) ?? [])
      .slice(0, MOST_CARDS),
    choices,
    lookedAt: [
      ...new Set(message.parts.flatMap((part) => (isToolPart(part) ? [lookedAt[part.type]] : []))),
    ],
    isSupported: isBackedUp([text, ...choices].join("\n"), facts),
  };
}
