export type SeasonTheme = "christmas" | "halloween" | "anniversary";
export type Season = { name: string; theme: SeasonTheme; first: string; last: string | null };

export const seasons: Season[] = [
  {
    name: "Disney Halloween Festival",
    theme: "halloween",
    first: "2026-09-26",
    last: "2026-11-01",
  },
  {
    name: "Disney Enchanted Christmas",
    theme: "christmas",
    first: "2026-11-07",
    last: "2027-01-06",
  },
  {
    name: "35 Years of Disneyland Paris",
    theme: "anniversary",
    first: "2027-04-12",
    last: null,
  },
];
