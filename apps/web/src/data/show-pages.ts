const SITE = "https://www.disneylandparis.com";

const pageByShowCode: ReadonlyMap<string, string> = new Map([
  ["P1GS21", "/en-gb/entertainment/disney-stars-on-parade"],
  ["P1GS32", "/en-usd/entertainment/disneyland-park/lets-sing-christmas-show"],
  ["P1GS34", "/en-int/entertainment/disneyland-park/lion-king-show"],
  ["P1GS57", "/en-usd/entertainment/disneyland-park/mickeys-dazzling-christmas-parade"],
  ["P1GS80", "/en-int/entertainment/disneyland-park/holiday-gathering"],
  ["P1GS95", "/en-usd/entertainment/disneyland-park/disney-princess-holiday-season-celebration"],
  ["P1GS97", "/en-gb/entertainment/disneyland-park/princess-auroras-magical-wishes"],
  ["P1GS99", "/en-usd/entertainment/nighttime-spectacular"],
  ["P1G121", "/en-int/entertainment/disneyland-park/magical-christmas-tree-lighting"],
  ["P2DS00", "/en-int/entertainment/disney-adventure-world/disney-cascade-of-lights"],
  ["P2GS33", "/en-usd/entertainment/disney-adventure-world/minnies-dream-factory"],
  ["P2GS54", "/en-usd/entertainment/disney-adventure-world/animation-academy"],
  ["P2GS58", "/en-usd/entertainment/disney-adventure-world/pixar-show"],
  [
    "P2GS63",
    "/en-usd/entertainment/walt-disney-studios-park/doctor-strange-mystery-of-the-mystics",
  ],
  ["P2GS78", "/en-int/entertainment/disney-adventure-world/disney-princess-cavalcade"],
  ["P2GS79", "/en-usd/entertainment/disney-adventure-world/ring-in-season-elsa-anna"],
  ["P2GS80", "/en-usd/entertainment/disney-adventure-world/arendelle-carollers"],
  ["P2GS83", "/en-gb/entertainment/disney-adventure-world/rise-of-doom"],
  ["P2YS03", "/en-usd/entertainment/disney-adventure-world/stitch-live"],
  ["P2YS08", "/en-usd/entertainment/disney-adventure-world/mickey-and-the-magician-show"],
]);

export function officialShowPage(code: string): string | null {
  const path = pageByShowCode.get(code);
  return path ? `${SITE}${path}` : null;
}
