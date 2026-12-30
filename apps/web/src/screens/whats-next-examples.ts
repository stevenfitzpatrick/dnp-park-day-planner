import {
  CalendarDays,
  Clock,
  Drama,
  FerrisWheel,
  Flag,
  type LucideIcon,
  Moon,
  Ruler,
  Sparkles,
  Star,
  Sunrise,
  Umbrella,
  Users,
  Utensils,
} from "lucide-react";

export type Kind = "Ride" | "Show" | "Food" | "Fireworks";
export type Picture = "ride" | "rain" | "parade" | "meal" | "fireworks" | "closed";
export type Idea = {
  kind: Kind;
  icon: LucideIcon;
  tag: string;
  headline: string;
  name: string;
  place: string;
  short: string;
  figure: string;
  unit: string;
  caption: string;
  why: string;
  facts: [LucideIcon, string][];
  picture: Picture;
  badge?: string;
};
export type Moment = {
  id: string;
  name: string;
  time: string;
  closed?: boolean;
  where: string;
  booking?: string;
  ideas: [Idea, Idea, Idea];
  others: Idea[];
  later: { icon: LucideIcon; time: string; name: string; when: string }[];
};

const ride = (
  name: string,
  place: string,
  wait: number,
  why: string,
  facts: Idea["facts"],
  more: Partial<Idea> = {},
): Idea => ({
  kind: "Ride",
  icon: FerrisWheel,
  tag: "Ride",
  headline: `Try ${name}`,
  name,
  place,
  short: place,
  figure: String(wait),
  unit: "min",
  caption: "queue now",
  why,
  facts,
  picture: "ride",
  ...more,
});
const show = (
  name: string,
  place: string,
  time: string,
  wait: string,
  why: string,
  more: Partial<Idea> = {},
): Idea => ({
  kind: "Show",
  icon: Drama,
  tag: "Show",
  headline: `See ${name}`,
  name,
  place,
  short: place,
  figure: time,
  unit: "",
  caption: wait,
  why,
  facts: [
    [Clock, `Starts ${time}`],
    [Users, "For everyone"],
  ],
  picture: "parade",
  ...more,
});
const food = (
  name: string,
  place: string,
  figure: string,
  caption: string,
  why: string,
  more: Partial<Idea> = {},
): Idea => ({
  kind: "Food",
  icon: Utensils,
  tag: "Food",
  headline: `Eat at ${name}`,
  name,
  place,
  short: "Open now",
  figure,
  unit: "",
  caption,
  why,
  facts: [
    [Clock, "Open now"],
    [Utensils, "Order at the counter"],
  ],
  picture: "meal",
  ...more,
});
const fireworks = (caption: string, why: string, more: Partial<Idea> = {}): Idea => ({
  kind: "Fireworks",
  icon: Sparkles,
  tag: "Fireworks",
  headline: "Fireworks at 21:30",
  name: "Fireworks",
  place: "Disneyland Park",
  short: "Disneyland Park",
  figure: "21:30",
  unit: "",
  caption,
  why,
  facts: [
    [Clock, "Starts 21:30"],
    [Moon, "Park closes 22:00"],
  ],
  picture: "fireworks",
  ...more,
});

const DISNEYLAND = "Disneyland Park";
const ADVENTURE = "Disney Adventure World";
const anyHeight: Idea["facts"][number] = [Users, "Everyone can ride"];

const hyperion = food(
  "Café Hyperion",
  "Discoveryland",
  "€16.50",
  "set menu, adult",
  "Burgers, nuggets and salads, and it’s open now. We can’t see its queue.",
  {
    badge: "Café Hyperion",
    facts: [
      [Users, "Children’s menu €10.50"],
      [Clock, "Open now"],
    ],
  },
);
const caseys = food(
  "Casey’s Corner",
  "Main Street",
  "€10.50",
  "hot dog",
  "Hot dogs and nuggets near the castle. We can’t see its queue.",
  { badge: "Casey’s Corner", short: "Hot dogs, open now" },
);
const arendelle = show(
  "A Celebration in Arendelle",
  ADVENTURE,
  "15:45",
  "next show",
  "It’s the next show in either park. Get there about 30 minutes early.",
);
const lateFireworks = fireworks(
  "tonight",
  "The night show starts at 21:30. We’ll nudge you when it’s time to find a spot.",
);

export const moments: [Moment, ...Moment[]] = [
  {
    id: "ride",
    time: "14:20",
    name: "Afternoon, no trip saved",
    where: "Anywhere in the parks",
    ideas: [
      ride(
        "Big Thunder Mountain",
        DISNEYLAND,
        25,
        "About half its usual queue of 49 minutes, and one of your starred rides.",
        [
          [Star, "Starred"],
          [Ruler, "102 cm or taller"],
        ],
        { headline: "Ride Big Thunder Mountain" },
      ),
      ride("Phantom Manor", DISNEYLAND, 5, "Almost no queue. It usually takes 15 minutes.", [
        anyHeight,
      ]),
      ride("Ratatouille", ADVENTURE, 30, "Well under its usual queue of 51 minutes.", [anyHeight]),
    ],
    others: [arendelle, hyperion, lateFireworks],
    later: [
      { icon: Drama, time: "15:45", name: "A Celebration in Arendelle", when: "in 1 h 25 min" },
      { icon: Flag, time: "17:30", name: "Parade", when: "in 3 h 10 min" },
      { icon: Sparkles, time: "21:30", name: "Fireworks", when: "in 7 h 10 min" },
    ],
  },
  {
    id: "rain",
    time: "11:15",
    name: "Rain, with a trip and a lunch booking",
    where: "You’re in Fantasyland",
    booking: "Lunch at 12:15. Leave by 11:53.",
    ideas: [
      ride(
        "It’s a Small World",
        "Fantasyland, 3 min walk",
        10,
        "It’s indoors, and rain is due at 11:35. You’d finish around 11:40, in time for lunch.",
        [[Umbrella, "Indoors"], anyHeight],
        { icon: Umbrella, picture: "rain" },
      ),
      ride(
        "Blanche-Neige et les Sept Nains",
        "Fantasyland, 4 min walk",
        5,
        "Also indoors, with half the queue. You’d be done well before lunch.",
        [[Umbrella, "Indoors"], anyHeight],
        { icon: Umbrella, picture: "rain", short: "Indoors, 4 min walk" },
      ),
      ride(
        "Dumbo the Flying Elephant",
        "Fantasyland, 4 min walk",
        10,
        "It’s outdoors, so go now if you want to beat the rain.",
        [anyHeight],
        { short: "Outdoors, 4 min walk" },
      ),
    ],
    others: [arendelle, hyperion, lateFireworks],
    later: [
      { icon: Utensils, time: "12:15", name: "Your lunch booking", when: "leave by 11:53" },
      { icon: Drama, time: "15:45", name: "A Celebration in Arendelle", when: "in 4 h 30 min" },
      { icon: Flag, time: "17:30", name: "Parade", when: "in 6 h 15 min" },
    ],
  },
  {
    id: "parade",
    time: "17:05",
    name: "Parade in 25 minutes",
    where: "Anywhere in the parks",
    ideas: [
      show(
        "the parade",
        DISNEYLAND,
        "17:30",
        "until it starts",
        "It starts at 17:30. Pick your place along the route now, before it fills up.",
        {
          name: "Parade",
          icon: Flag,
          tag: "Parade",
          headline: "Find a spot for the parade",
          figure: "25",
          unit: "min",
        },
      ),
      ride(
        "Le Carrousel de Lancelot",
        DISNEYLAND,
        5,
        "A quick one before the parade at 17:30.",
        [anyHeight],
        { short: "A quick ride first" },
      ),
      show(
        "Mickey and the Magician",
        ADVENTURE,
        "18:15",
        "next show",
        "Skip the parade and get a good seat. Arrive about 30 minutes early.",
      ),
    ],
    others: [hyperion, lateFireworks],
    later: [
      { icon: Drama, time: "18:15", name: "Mickey and the Magician", when: "in 1 h 10 min" },
      { icon: Sparkles, time: "21:30", name: "Fireworks", when: "in 4 h 25 min" },
      { icon: Moon, time: "22:00", name: "Parks close", when: "in 4 h 55 min" },
    ],
  },
  {
    id: "lunch",
    time: "12:10",
    name: "Lunchtime",
    where: "Anywhere in the parks",
    ideas: [
      { ...hyperion, tag: "Lunch", headline: "Lunch at Café Hyperion" },
      { ...caseys, tag: "Lunch", headline: "Lunch at Casey’s Corner" },
      ride(
        "Peter Pan’s Flight",
        DISNEYLAND,
        30,
        "Not hungry yet? Its queue is well under the usual 55 minutes.",
        [anyHeight],
        { short: "Usually 55 min" },
      ),
    ],
    others: [arendelle, lateFireworks],
    later: [
      { icon: Drama, time: "15:45", name: "A Celebration in Arendelle", when: "in 3 h 35 min" },
      { icon: Flag, time: "17:30", name: "Parade", when: "in 5 h 20 min" },
      { icon: Sparkles, time: "21:30", name: "Fireworks", when: "in 9 h 20 min" },
    ],
  },
  {
    id: "fireworks",
    time: "20:45",
    name: "Fireworks in 45 minutes",
    where: "Anywhere in the parks",
    ideas: [
      fireworks(
        "until they start",
        "The night show starts at 21:30. The best views go early, so head over now.",
        { headline: "Get a spot for the fireworks", figure: "45", unit: "min" },
      ),
      ride(
        "Buzz Lightyear Laser Blast",
        DISNEYLAND,
        10,
        "Time for one more. Its usual queue is 37 minutes.",
        [anyHeight],
        { short: "Time for one more" },
      ),
      ride(
        "Pirates of the Caribbean",
        DISNEYLAND,
        5,
        "Time for one more, then straight to your spot.",
        [anyHeight],
        { short: "Time for one more" },
      ),
    ],
    others: [
      show(
        "the night show",
        DISNEYLAND,
        "21:30",
        "last show today",
        "The daytime shows have finished, so this is the last one.",
        { picture: "fireworks" },
      ),
      caseys,
    ],
    later: [
      { icon: Sparkles, time: "21:30", name: "Fireworks start", when: "in 45 min" },
      { icon: Moon, time: "22:00", name: "Parks close", when: "in 1 h 15 min" },
    ],
  },
  {
    id: "closed",
    time: "23:10",
    name: "Parks closed for the night",
    closed: true,
    where: "Both parks",
    ideas: [
      ride(
        "Crush’s Coaster",
        ADVENTURE,
        0,
        "It usually has the longest queue of all, 72 minutes. Be at the gates before 09:30.",
        [
          [Clock, "Opens 09:30"],
          [Ruler, "107 cm or taller"],
        ],
        {
          icon: Moon,
          tag: "Tomorrow",
          headline: "Start with Crush’s Coaster",
          figure: "09:30",
          unit: "",
          caption: "parks open",
          picture: "closed",
        },
      ),
      ride(
        "Peter Pan’s Flight",
        DISNEYLAND,
        0,
        "The one to start with in Disneyland Park. It usually takes 55 minutes.",
        [[Clock, "Opens 09:30"], anyHeight],
        {
          tag: "Tomorrow",
          headline: "Start with Peter Pan’s Flight",
          short: "If you start in Disneyland Park",
          figure: "09:30",
          unit: "",
          caption: "parks open",
          picture: "closed",
        },
      ),
      show(
        "A Celebration in Arendelle",
        ADVENTURE,
        "11:00",
        "tomorrow",
        "It’s the first show of the day tomorrow.",
        { icon: CalendarDays, tag: "Tomorrow", short: "First show tomorrow" },
      ),
    ],
    others: [
      food(
        "Market House Deli",
        "Main Street",
        "09:30",
        "tomorrow",
        "Pastries and hot drinks near the entrance when the park opens.",
        { badge: "Market House Deli", tag: "Tomorrow", facts: [[Clock, "Opens with the park"]] },
      ),
      { ...lateFireworks, caption: "tomorrow", why: "The next night show is tomorrow at 21:30." },
    ],
    later: [
      { icon: Sunrise, time: "09:30", name: "Both parks open", when: "tomorrow" },
      { icon: Drama, time: "11:00", name: "First show", when: "tomorrow" },
      { icon: Flag, time: "17:30", name: "Parade", when: "tomorrow" },
    ],
  },
];
