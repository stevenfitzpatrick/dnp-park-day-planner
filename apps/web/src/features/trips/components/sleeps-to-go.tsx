import { useState } from "react";
import { useToday } from "@/shared/hooks/clock.ts";
import { useTrip } from "../state/trip-context.tsx";
import { type CountdownTile, countdownTiles } from "../utils/countdown-pages.ts";
import { sleepsUntil } from "../utils/trip-cheer.ts";

let hasLandedOnToday = false;

/** Hangs over the bottom edge of the sky, so it has to follow the page title. */
export function SleepsToGo() {
  const { dates } = useTrip().trip.plan;
  const today = useToday();
  const [isTurning, setIsTurning] = useState(!hasLandedOnToday);
  const sleeps = dates ? sleepsUntil(dates, today) : 0;
  if (sleeps < 1) return null;
  const words = sleeps === 1 ? "sleep to go" : "sleeps to go";
  const landOnToday = () => {
    hasLandedOnToday = true;
    setIsTurning(false);
  };
  return (
    <p className="relative z-[1] -mt-[92px] mb-5 grid justify-items-center gap-1.5 px-4 desk:-mt-[120px] desk:mb-8">
      <span className="sr-only">
        {sleeps} {words}
      </span>
      <span
        aria-hidden="true"
        className="flex gap-2 rounded-3xl border border-line bg-surface p-3 shadow-xl desk:gap-3 desk:p-4"
        onAnimationEnd={({ animationName, target, currentTarget }) => {
          const lastLeaf = currentTarget.lastElementChild?.lastElementChild;
          if (animationName === "page-turn" && target === lastLeaf) landOnToday();
        }}
      >
        {countdownTiles(sleeps).map(({ place, digit, turns }) => (
          <span
            key={place}
            className="page-tile grid h-[3.6rem] w-[2.5rem] place-items-center rounded-[11px] bg-paper font-bold text-[2.4rem] text-accent leading-none tabular-nums desk:h-[5.25rem] desk:rounded-[7px] desk:w-[3.75rem] desk:text-[3.6rem]"
          >
            {digit}
            {isTurning && <TurningPages turns={turns} />}
          </span>
        ))}
      </span>
      <span aria-hidden="true" className="font-bold text-xl desk:text-2xl">
        {words}
      </span>
    </p>
  );
}

function TurningPages({ turns }: Pick<CountdownTile, "turns">) {
  const [first] = turns;
  if (!first) return null;
  return (
    <>
      <span className="page-rest" data-digit={first.from} />
      {turns.map(({ turn, from, to }) => (
        <span key={turn} className="page-leaf" data-turn={turn}>
          <span className="page-front" data-digit={from} />
          <span className="page-back" data-digit={to} />
        </span>
      ))}
    </>
  );
}
