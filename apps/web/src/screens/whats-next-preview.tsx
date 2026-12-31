import {
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  Drama,
  FerrisWheel,
  type LucideIcon,
  MapPin,
  RefreshCw,
  Sparkles,
  Utensils,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import { useSearchParams } from "react-router";
import closed from "../assets/looks/closed.svg?no-inline";
import fireworks from "../assets/looks/fireworks.svg?no-inline";
import meal from "../assets/looks/meal.svg?no-inline";
import parade from "../assets/looks/parade.svg?no-inline";
import rain from "../assets/looks/rain.svg?no-inline";
import ride from "../assets/looks/ride.svg?no-inline";
import { notify, PressArea, SelectField, ToggleChoice } from "../ui/controls.tsx";
import { Hero, PageBody } from "../ui/hero.tsx";
import { restaurantBadge } from "../ui/restaurant-art.tsx";
import { ParkTimes, ShowTimes } from "./day-cards.tsx";
import { ParkBusyness } from "./park-busyness.tsx";
import { type Idea, type Kind, type Moment, moments } from "./whats-next-examples.ts";
import "./whats-next-preview.css";

const pictures = { closed, fireworks, meal, parade, rain, ride };

const looks = [
  { id: "1", name: "1" },
  { id: "2", name: "2" },
  { id: "3", name: "3" },
  { id: "4", name: "4" },
  { id: "5", name: "5" },
] as const;
const lookNames = {
  1: "One answer and two spares",
  2: "Park tickets",
  3: "Now, then the rest of your day",
  4: "Picture postcard",
  5: "Best pick, with a menu",
};
type Look = keyof typeof lookNames;

const kinds: { kind: Kind; icon: LucideIcon }[] = [
  { kind: "Ride", icon: FerrisWheel },
  { kind: "Show", icon: Drama },
  { kind: "Food", icon: Utensils },
  { kind: "Fireworks", icon: Sparkles },
];

type LookProps = {
  moment: Moment;
  idea: Idea;
  spares: Idea[];
  onPick: (idea: Idea) => void;
  onNext: () => void;
};

export function WhatsNextPreview() {
  const [params, setParams] = useSearchParams();
  const look = looks.find(({ id }) => id === params.get("look"))?.id ?? "1";
  const moment = moments.find(({ id }) => id === params.get("moment")) ?? moments[0];
  const [picked, setPicked] = useState<{ moment: Moment; idea: Idea }>();
  const idea = picked?.moment === moment ? picked.idea : moment.ideas[0];
  const onPick = (next: Idea) => setPicked({ moment, idea: next });
  const onNext = () => {
    const place = moment.ideas.indexOf(idea);
    onPick(moment.ideas[(place + 1) % moment.ideas.length] ?? moment.ideas[0]);
  };
  const go = (change: { look?: string; moment?: string }) =>
    setParams({ look, moment: moment.id, ...change }, { replace: true, preventScrollReset: true });
  const props = {
    moment,
    idea,
    spares: moment.ideas.filter((other) => other !== idea).slice(0, 2),
    onPick,
    onNext,
  };
  const Card = cards[look];
  const isPostcard = look === "4";

  return (
    <>
      <div className="gutter border-line border-b bg-paper py-2 text-ink">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
          <ToggleChoice
            label="Look"
            options={looks}
            value={look}
            onChange={(id) => go({ look: id })}
          />
          <p className="font-semibold text-sm phone:w-full">{lookNames[look]}</p>
          <div className="min-w-0 phone:w-full">
            <SelectField
              label="Moment"
              value={moment.id}
              options={moments}
              onChange={(id) => go({ moment: id })}
            />
          </div>
        </div>
      </div>
      <Hero size="home" mood={moment.closed ? "sleeping" : undefined}>
        <h1 className="font-semibold text-lg desk:text-xl">
          {isPostcard ? "Right now in the parks" : "What’s next?"}
        </h1>
        <h2 className="text-balance font-bold text-4xl leading-tight tracking-tight desk:text-6xl desk:leading-none">
          {isPostcard ? "What’s next?" : idea.headline}
        </h2>
      </Hero>
      <PageBody>
        <section
          aria-label="What’s next"
          className={`wn look-${look} -mt-[52px] desk:-mt-[88px] relative`}
        >
          <Card {...props} />
        </section>
        {!moment.closed && <ParkBusyness />}
        <div className="grid items-start gap-4 desk:grid-cols-2 desk:gap-6">
          <ParkTimes />
          <ShowTimes />
        </div>
      </PageBody>
    </>
  );
}

const cards: Record<Look, (props: LookProps) => ReactNode> = {
  1: OneAnswer,
  2: Tickets,
  3: RestOfDay,
  4: Postcard,
  5: BestPick,
};

function OneAnswer(props: LookProps) {
  const { idea, spares, onPick } = props;
  return (
    <>
      <div className="lft">
        <div className="top">
          <Mark idea={idea} />
          <span className="g">
            <b>{idea.tag}</b>
            <small>{idea.place}</small>
          </span>
          <span className="r">
            <Figure idea={idea} />
          </span>
        </div>
        <Details {...props} />
        <Actions {...props} />
      </div>
      <div className="rgt">
        <p className="or">Or how about</p>
        <ul>
          {spares.map((spare) => (
            <li key={spare.name}>
              <PressArea className="row" onPress={() => onPick(spare)}>
                <span className="ci sm">
                  <spare.icon aria-hidden="true" size={18} />
                </span>
                <span className="g">
                  <b>{spare.name}</b>
                  <small>{spare.short}</small>
                </span>
                <b className="v">
                  {spare.figure} {spare.unit}
                </b>
                <ChevronRight aria-hidden="true" size={18} />
              </PressArea>
            </li>
          ))}
        </ul>
        <Where {...props} />
      </div>
    </>
  );
}

function Tickets(props: LookProps) {
  const { moment, idea, spares, onPick } = props;
  return (
    <>
      <div className="tk">
        <div className="tm">
          <p className="adm">
            <idea.icon aria-hidden="true" size={18} />
            {idea.tag} · {idea.place.split(",")[0]}
          </p>
          <p>{idea.why}</p>
          <Facts idea={idea} />
        </div>
        <div className="ts">
          <Figure idea={idea} />
        </div>
      </div>
      <div className="sm2">
        {spares.map((spare) => (
          <PressArea key={spare.name} className="tk2" onPress={() => onPick(spare)}>
            <b>{spare.name}</b>
            <small>{spare.short}</small>
            <b className="v">
              {spare.figure} {spare.unit}
            </b>
          </PressArea>
        ))}
      </div>
      <div className="ft">
        <BookingNote moment={moment} />
        <Actions {...props} />
        <Where {...props} />
      </div>
    </>
  );
}

function RestOfDay(props: LookProps) {
  const { moment, idea } = props;
  return (
    <>
      <ol>
        <li className="nw">
          <span className="ci nd">
            <idea.icon aria-hidden="true" size={22} />
          </span>
          <div className="g">
            <div className="nl">
              <span className="or">{moment.closed ? "First thing" : "Now"}</span>
              <span>
                <Figure idea={idea} />
              </span>
            </div>
            <p>{idea.why}</p>
            <Facts idea={idea} />
            <Actions {...props} />
          </div>
        </li>
        {moment.later.map(({ icon: Icon, time, name, when }) => (
          <li key={time}>
            <span className="ci nd">
              <Icon aria-hidden="true" size={18} />
            </span>
            <div className="lt">
              <span className="tt">{time}</span>
              <span className="g">
                <b>{name}</b>
                <small>{when}</small>
              </span>
            </div>
          </li>
        ))}
      </ol>
      <div className="cp">
        <Where {...props} />
      </div>
    </>
  );
}

function Postcard(props: LookProps) {
  const { idea, spares, onPick } = props;
  return (
    <>
      <div className="pc">
        <img src={pictures[idea.picture]} alt="" className="size-full object-cover" />
        <span className="tg">
          <idea.icon aria-hidden="true" size={17} />
          {idea.tag}
        </span>
        <span className="nb">
          <Figure idea={idea} />
        </span>
      </div>
      <div className="bd">
        <h3>{idea.headline}</h3>
        <Details {...props} />
        <Actions {...props} />
        <p className="or">Or how about</p>
        <div className="al">
          {spares.map((spare) => (
            <PressArea key={spare.name} className="b" onPress={() => onPick(spare)}>
              <spare.icon aria-hidden="true" size={17} />
              <span>{spare.name}</span>
              <b>
                {spare.figure} {spare.unit}
              </b>
            </PressArea>
          ))}
        </div>
        <Where {...props} />
      </div>
    </>
  );
}

function BestPick(props: LookProps) {
  const { moment, idea, onPick } = props;
  const [best] = moment.ideas;
  const firstOf = (kind: Kind) =>
    [...moment.ideas, ...moment.others].find((other) => other.kind === kind);
  return (
    <>
      <div className="ch">
        {kinds.map(({ kind, icon: Icon }) => {
          const first = firstOf(kind);
          return (
            <PressArea
              key={kind}
              className={`c ${idea.kind === kind ? "on" : ""}`}
              onPress={() => first && onPick(first)}
            >
              {best.kind === kind && (
                <span className="bn">{moment.closed ? "First" : "Best now"}</span>
              )}
              <Icon aria-hidden="true" size={22} />
              {kind}
            </PressArea>
          );
        })}
      </div>
      <div className="ln">
        <span className="nb">
          <Figure idea={idea} />
        </span>
        <p>{idea.why}</p>
      </div>
      <Facts idea={idea} />
      <BookingNote moment={moment} />
      <Actions {...props} />
      <Where {...props} />
    </>
  );
}

function Mark({ idea: { badge, icon: Icon } }: { idea: Idea }) {
  const src = badge && restaurantBadge(badge);
  return src ? (
    <img src={src} alt="" width={48} height={48} className="mk" />
  ) : (
    <span className="mk ci size-[48px]">
      <Icon aria-hidden="true" size={24} />
    </span>
  );
}

function Figure({ idea: { figure, unit, caption } }: { idea: Idea }) {
  return (
    <>
      <span className="big">
        <b className={figure.length > 3 ? "w" : ""}>{figure}</b> {unit}
      </span>{" "}
      <span className="cap">{caption}</span>
    </>
  );
}

function Facts({ idea: { facts } }: { idea: Idea }) {
  return (
    <p className="fa">
      {facts.map(([Icon, words]) => (
        <span key={words}>
          <Icon aria-hidden="true" size={17} />
          {words}
        </span>
      ))}
    </p>
  );
}

function BookingNote({ moment: { booking } }: { moment: Moment }) {
  return booking ? (
    <p className="bk">
      <Utensils aria-hidden="true" size={18} />
      <b>{booking}</b>
    </p>
  ) : null;
}

function Details({ moment, idea }: LookProps) {
  return (
    <>
      <p>{idea.why}</p>
      <Facts idea={idea} />
      <BookingNote moment={moment} />
    </>
  );
}

const explain = (words: string) => () => notify("success", "Just a preview", words);

function Actions({ moment, idea, onNext }: LookProps) {
  const extra = moment.closed
    ? {
        icon: CalendarDays,
        label: "Tomorrow’s times",
        press: explain("This will open tomorrow’s park and show times."),
      }
    : idea.kind === "Food"
      ? {
          icon: BookOpen,
          label: "See menu",
          press: explain("This will open the restaurant’s menu."),
        }
      : moment.booking
        ? { icon: Check, label: "Done", press: onNext }
        : null;
  return (
    <div className="bt">
      {extra && (
        <PressArea className="b pri" onPress={extra.press}>
          <extra.icon aria-hidden="true" size={20} />
          {extra.label}
        </PressArea>
      )}
      <PressArea className={extra ? "b" : "b pri"} onPress={onNext}>
        <RefreshCw aria-hidden="true" size={20} />
        Something else
      </PressArea>
    </div>
  );
}

function Where({ moment: { where } }: LookProps) {
  return (
    <PressArea
      className="wh"
      onPress={explain("This will let you choose your park or land, for closer suggestions.")}
    >
      <MapPin aria-hidden="true" size={17} />
      {where}
      <ChevronDown aria-hidden="true" size={17} />
    </PressArea>
  );
}
