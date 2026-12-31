import { DISNEY_VILLAGE } from "./restaurant-facts.ts";

export type Place = { id: string; name: string; areaId: string; group?: string };

const place = (id: string, name: string, areaId: string): Place => ({ id, name, areaId });
const inVillage = (id: string, name: string): Place => ({
  ...place(id, name, "resort"),
  group: DISNEY_VILLAGE,
});
const inHotel = (id: string, name: string): Place => ({
  ...place(id, name, "resort"),
  group: "Disney hotels",
});

export const characterRestaurants: Place[] = [
  place("auberge-de-cendrillon", "Auberge de Cendrillon", "fantasyland"),
  place("plaza-gardens", "Plaza Gardens Restaurant", "main-street"),
  place("regal-view", "The Regal View Restaurant", "adventure-way"),
  inHotel("royal-banquet", "The Royal Banquet"),
  inHotel("table-de-lumiere", "La Table de Lumière"),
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
  place("pym-kitchen", "PYM Kitchen", "avengers-campus"),
  inVillage("annettes-diner", "Annette's Diner"),
  inVillage("billy-bobs", "Billy Bob's Buffet"),
  inVillage("brasserie-rosalie", "Brasserie Rosalie"),
  inVillage("casa-giulia", "Casa Giulia"),
  inVillage("la-grange", "La Grange at Billy Bob's"),
  inVillage("royal-pub", "The Royal Pub"),
  inVillage("sports-bar", "Sports Bar & Lounge"),
  inVillage("steakhouse", "The Steakhouse"),
  inHotel("beaver-creek-tavern", "Beaver Creek Tavern"),
  inHotel("cape-cod", "Cape Cod"),
  inHotel("chuck-wagon-cafe", "Chuck Wagon Café"),
  inHotel("crocketts-tavern", "Crockett's Tavern"),
  inHotel("downtown-restaurant", "Downtown Restaurant"),
  inHotel("hunters-grill", "Hunter's Grill"),
  inHotel("la-cantina", "La Cantina"),
  inHotel("la-foret-secrete", "La Forêt Secrète"),
  inHotel("manhattan-restaurant", "Manhattan Restaurant"),
  inHotel("yacht-club", "Yacht Club"),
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
