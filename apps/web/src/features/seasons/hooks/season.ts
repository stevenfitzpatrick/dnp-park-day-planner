import { useToday } from "@/shared/hooks/clock.ts";
import { type Season, seasons } from "../data/seasons.ts";

export const seasonOn = (date: string, listed: Season[] = seasons): Season | null =>
  listed.findLast(({ first, last }) => first <= date && (last === null || date <= last)) ?? null;

export const useSeason = () => seasonOn(useToday());
