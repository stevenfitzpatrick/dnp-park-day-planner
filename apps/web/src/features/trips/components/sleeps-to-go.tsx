import { useToday } from "@/shared/hooks/clock.ts";
import { useTrip } from "../state/trip-context.tsx";
import { sleepsUntil } from "../utils/trip-cheer.ts";

const FEWEST_TILES = 3;
const places = ["ones", "tens", "hundreds", "thousands", "ten thousands"];

/** Hangs over the bottom edge of the sky, so it has to follow the page title. */
export function SleepsToGo() {
  const { dates } = useTrip().trip.plan;
  const today = useToday();
  const sleeps = dates ? sleepsUntil(dates, today) : 0;
  if (sleeps < 1) return null;
  const digits = [...String(sleeps).padStart(FEWEST_TILES, "0")];
  const words = sleeps === 1 ? "sleep to go" : "sleeps to go";
  return (
    <p className="relative z-[1] -mt-[92px] mb-5 grid justify-items-center gap-1.5 px-4 desk:-mt-[120px] desk:mb-8">
      <span className="sr-only">
        {sleeps} {words}
      </span>
      <span
        aria-hidden="true"
        className="flex gap-2 rounded-3xl border border-line bg-surface p-3 shadow-xl desk:gap-3 desk:p-4"
      >
        {digits.map((digit, i) => (
          <span
            key={places[digits.length - 1 - i]}
            className="grid h-[3.6rem] w-[2.5rem] place-items-center rounded-[11px] bg-paper font-bold text-[2.4rem] text-accent leading-none tabular-nums desk:h-[5.25rem] desk:rounded-[7px] desk:w-[3.75rem] desk:text-[3.6rem]"
          >
            {digit}
          </span>
        ))}
      </span>
      <span aria-hidden="true" className="font-bold text-xl desk:text-2xl">
        {words}
      </span>
    </p>
  );
}
