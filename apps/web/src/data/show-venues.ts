const venueByShowCode: ReadonlyMap<string, string> = new Map([
  ["P1GS32", "Videopolis, Discoveryland"],
  ["P1GS34", "Frontierland Theater"],
  ["P1GS57", "Main Street, U.S.A."],
  ["P1GS99", "Sleeping Beauty Castle"],
  ["P1G121", "Town Square, Main Street"],
  ["P2GS33", "Studio D"],
  ["P2GS54", "World Premiere Plaza"],
  ["P2GS58", "Studio Theater"],
  ["P2GS63", "Avengers Campus"],
  ["P2GS76", "Arendelle Bay"],
  ["P2GS79", "Arendelle Bay"],
  ["P2GS80", "Arendelle village"],
  ["P2GS81", "Adventure Way, by the lake"],
  ["P2GS83", "Avengers Campus"],
  ["P2YS03", "World Premiere Plaza"],
  ["P2YS08", "Animagique Theater"],
]);

export const showVenue = (code: string): string | null => venueByShowCode.get(code) ?? null;
