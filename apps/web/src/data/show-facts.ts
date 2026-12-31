type ShowFacts = { venue?: string; about: string };

const factsByShowCode: ReadonlyMap<string, ShowFacts> = new Map([
  ["P1GS21", { about: "Big daytime parade of Disney and Pixar floats" }],
  ["P1GS32", { venue: "Videopolis, Discoveryland", about: "Carols with Mickey and friends" }],
  [
    "P1GS34",
    { venue: "Frontierland Theater", about: "Simba's story in song, dance and acrobatics" },
  ],
  ["P1GS57", { venue: "Main Street, U.S.A.", about: "Festive floats, with Santa in his sleigh" }],
  ["P1GS80", { venue: "Town Square", about: "Mickey and friends get ready for the parade" }],
  ["P1GS95", { venue: "Central Plaza", about: "Princesses dance to celebrate the season" }],
  ["P1GS97", { venue: "Castle Courtyard", about: "Aurora and the good fairies share wishes" }],
  ["P1GS99", { venue: "Sleeping Beauty Castle", about: "Lights, fountains and fireworks" }],
  ["P1G121", { venue: "Town Square", about: "A live choir as the Christmas tree lights up" }],
  ["P2DS00", { venue: "Adventure Bay", about: "Drones, water and light over the lake" }],
  ["P2GS33", { venue: "Studio D", about: "Join in at Minnie's musical workshop" }],
  ["P2GS54", { venue: "World Premiere Plaza", about: "Learn to draw a Disney character" }],
  ["P2GS58", { venue: "Studio Theater", about: "Pixar stories with live music and dance" }],
  ["P2GS63", { venue: "Avengers Campus", about: "Doctor Strange's rooftop magic battle" }],
  ["P2GS76", { venue: "Arendelle Bay", about: "Join in with Anna, Elsa, Olaf and Kristoff" }],
  ["P2GS78", { venue: "Adventure Way", about: "Floats with Moana, Rapunzel, Tiana and Raya" }],
  ["P2GS79", { venue: "Arendelle Bay", about: "A short winter celebration with the sisters" }],
  ["P2GS80", { venue: "Arendelle village", about: "Olaf's festive songs, sung by a choir" }],
  ["P2GS81", { venue: "Adventure Way", about: "Goofy conducts a concert by the lake" }],
  ["P2GS83", { venue: "Avengers Campus", about: "Heroes take on Doctor Doom after dark" }],
  ["P2YS03", { venue: "World Premiere Plaza", about: "Stitch chats and jokes with the audience" }],
  ["P2YS08", { venue: "Animagique Theater", about: "Stage illusions set to classic Disney songs" }],
]);

export const showFacts = (code: string): ShowFacts | null => factsByShowCode.get(code) ?? null;
