/** Real places people book, by the area they are in. Sources are in docs/data-sources.md. */
export type Place = { id: string; name: string; areaId: string };

const place = (id: string, name: string, areaId: string): Place => ({ id, name, areaId });

export const characterRestaurants: Place[] = [
  place("auberge-de-cendrillon", "Auberge de Cendrillon", "fantasyland"),
  place("plaza-gardens", "Plaza Gardens Restaurant", "main-street"),
  place("regal-view", "The Regal View Restaurant", "adventure-way"),
  place("royal-banquet", "The Royal Banquet", "resort"),
  place("table-de-lumiere", "La Table de Lumière", "resort"),
];

export const restaurants: Place[] = [
  ...characterRestaurants,
  place("agrabah-cafe", "Agrabah Café", "adventureland"),
  place("captain-jacks", "Captain Jack's", "adventureland"),
  place("silver-spur", "Silver Spur Steakhouse", "frontierland"),
  place("lucky-nugget", "The Lucky Nugget Saloon", "frontierland"),
  place("victorias", "Victoria's Home-Style Restaurant", "main-street"),
  place("walts", "Walt's", "main-street"),
  place("bistrot-chez-remy", "Bistrot Chez Rémy", "worlds-of-pixar"),
  place("annettes-diner", "Annette's Diner", "resort"),
  place("billy-bobs", "Billy Bob's", "resort"),
  place("brasserie-rosalie", "Brasserie Rosalie", "resort"),
  place("downtown-restaurant", "Downtown Restaurant", "resort"),
  place("manhattan-restaurant", "Manhattan Restaurant", "resort"),
  place("rainforest-cafe", "Rainforest Cafe", "resort"),
  place("royal-pub", "The Royal Pub", "resort"),
  place("steakhouse", "The Steakhouse", "resort"),
  place("yacht-club", "Yacht Club", "resort"),
].toSorted((a, b) => a.name.localeCompare(b.name));

export const shows: Place[] = [
  place("celebration-in-arendelle", "A Celebration in Arendelle", "world-of-frozen"),
  place("mickey-and-the-magician", "Mickey and the Magician", "world-premiere"),
  place("stitch-live", "Stitch Live!", "world-premiere"),
  place("lion-king", "The Lion King: Rhythms of the Pride Lands", "frontierland"),
  place("together", "TOGETHER: a Pixar Musical Adventure", "world-premiere"),
];

export const fireworks: Place[] = [
  place("cascade-of-lights", "Disney Cascade of Lights", "adventure-way"),
  place("tales-of-magic", "Disney Tales of Magic", "main-street"),
];

export type Hotel = { id: string; name: string; hasExtraMagicTime: boolean };

export const hotels: Hotel[] = [
  { id: "disneyland-hotel", name: "Disneyland Hotel", hasExtraMagicTime: true },
  { id: "new-york", name: "Hotel New York", hasExtraMagicTime: true },
  { id: "newport-bay", name: "Newport Bay Club", hasExtraMagicTime: true },
  { id: "sequoia-lodge", name: "Sequoia Lodge", hasExtraMagicTime: true },
  { id: "cheyenne", name: "Hotel Cheyenne", hasExtraMagicTime: true },
  { id: "santa-fe", name: "Hotel Santa Fe", hasExtraMagicTime: true },
  { id: "davy-crockett", name: "Davy Crockett Ranch", hasExtraMagicTime: true },
  { id: "villages-nature", name: "Les Villages Nature Paris", hasExtraMagicTime: true },
  { id: "other", name: "Another hotel", hasExtraMagicTime: false },
];
