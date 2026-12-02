import * as L from "lucide";
import type { Category } from "./types";

type Node = [string, Record<string, string | number>][];
const svg = (node: Node) =>
  node.map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(" ")}/>`).join("");

// Drawn by hand: Lucide has no basketball or soccer ball.
const BASKETBALL = '<circle cx="12" cy="12" r="10"/><path d="M12 2v20M2 12h20M5 5.5c2.6 3.6 2.6 9.4 0 13M19 5.5c-2.6 3.6-2.6 9.4 0 13"/>';
const SOCCER = '<circle cx="12" cy="12" r="10"/><path d="M12 7.5l4.3 3.1-1.6 5H9.3l-1.6-5z"/><path d="M12 7.5V2.2M16.3 10.6l4.9-1.7M14.7 15.6l3 4.3M9.3 15.6l-3 4.3M7.7 10.6 2.8 8.9"/>';

export type EventIconDef = { key: string; label: string; path: string; category: Category; words: string[] };

// Order matters only for ties: more specific pictures come first.
const DEFS: [string, string, string, Category, string[]][] = [
  // sports
  ["volleyball", "Volleyball", svg(L.Volleyball as Node), "sports", ["volleyball", "spikeball"]],
  ["basketball", "Basketball", BASKETBALL, "sports", ["basketball", "hoops", "3v3", "5v5", "nba"]],
  ["soccer", "Soccer", SOCCER, "sports", ["soccer", "futbol", "fútbol", "football", "7v7", "11v11"]],
  ["running", "Running", svg(L.Footprints as Node), "sports", ["run", "running", "5k", "10k", "marathon", "run club", "jog", "walk"]],
  ["cycling", "Cycling", svg(L.Bike as Node), "sports", ["bike", "biking", "cycling", "cycle", "ride"]],
  ["fitness", "Workout", svg(L.Dumbbell as Node), "sports", ["gym", "workout", "fitness", "lifting", "crossfit", "bootcamp", "boxing"]],
  ["yoga", "Yoga", svg(L.PersonStanding as Node), "sports", ["yoga", "pilates", "stretch", "meditation"]],
  ["swimming", "Swimming", svg(L.Waves as Node), "sports", ["swim", "swimming", "pool", "surf", "kayak", "paddle", "lake", "river"]],
  ["hiking", "Hiking", svg(L.Mountain as Node), "sports", ["hike", "hiking", "trail", "climbing", "climb"]],
  ["golf", "Golf", svg(L.Flag as Node), "sports", ["golf", "mini golf", "putt"]],
  ["target", "Target games", svg(L.Target as Node), "sports", ["darts", "archery", "axe", "shooting", "cornhole", "pickleball", "tennis"]],
  ["trophy", "Tournament", svg(L.Trophy as Node), "sports", ["tournament", "championship", "league", "finals", "competition", "throwdown", "contest"]],
  // music
  ["mic", "Open mic", svg(L.MicVocal as Node), "nightlife", ["open mic", "karaoke", "comedy", "stand up", "standup", "poetry", "spoken word"]],
  ["guitar", "Live band", svg(L.Guitar as Node), "concert", ["guitar", "band", "acoustic", "rock", "country", "mariachi", "conjunto", "tejano"]],
  ["dj", "DJ set", svg(L.Disc3 as Node), "nightlife", ["dj", "edm", "house", "techno", "rave", "set", "club"]],
  ["headphones", "Listening party", svg(L.Headphones as Node), "concert", ["listening", "vinyl", "silent disco", "beats"]],
  ["music", "Music", svg(L.Music as Node), "concert", ["music", "concert", "live music", "jazz", "orchestra", "symphony", "festival", "show", "choir", "hip hop"]],
  // food & drink
  ["truck", "Food trucks", svg(L.Truck as Node), "food", ["food truck", "food trucks", "truck", "trucks"]],
  ["pizza", "Pizza", svg(L.Pizza as Node), "food", ["pizza"]],
  ["bbq", "BBQ", svg(L.Flame as Node), "food", ["bbq", "barbecue", "barbeque", "grill", "cookout", "carne asada", "smoked", "brisket", "fajitas"]],
  ["sandwich", "Tacos & sandwiches", svg(L.Sandwich as Node), "food", ["sandwich", "burger", "burgers", "tacos", "taco", "lunch"]],
  ["brunch", "Brunch", svg(L.Croissant as Node), "food", ["brunch", "breakfast", "bakery", "pastry", "pan dulce", "donuts"]],
  ["dessert", "Dessert", svg(L.IceCreamCone as Node), "food", ["dessert", "ice cream", "paletas", "sweets", "raspas"]],
  ["cake", "Celebration", svg(L.Cake as Node), "hangout", ["birthday", "anniversary", "cake", "celebration", "quinceañera", "quinceanera"]],
  ["market", "Market", svg(L.Store as Node), "food", ["market", "farmers market", "night market", "pop up", "popup", "mercado", "vendors"]],
  ["shopping", "Shopping", svg(L.ShoppingBag as Node), "other", ["shopping", "vintage", "thrift", "sale", "swap"]],
  ["coffee", "Coffee", svg(L.Coffee as Node), "coffee", ["coffee", "latte", "espresso", "barista", "cafe", "café", "tea", "matcha"]],
  ["beer", "Drinks", svg(L.Beer as Node), "nightlife", ["beer", "brewery", "happy hour", "drinks", "bar", "pub", "icehouse"]],
  ["wine", "Wine", svg(L.Wine as Node), "nightlife", ["wine", "tasting", "vineyard"]],
  ["cocktail", "Cocktails", svg(L.Martini as Node), "nightlife", ["cocktail", "cocktails", "margarita", "margaritas", "lounge", "speakeasy"]],
  ["food", "Food", svg(L.Utensils as Node), "food", ["food", "dinner", "potluck", "eat", "eats", "tasting menu", "festival"]],
  // business
  ["pitch", "Pitch night", svg(L.Presentation as Node), "business", ["pitch", "demo day", "talk", "talks", "panel", "conference", "summit", "keynote"]],
  ["tech", "Tech", svg(L.Laptop as Node), "business", ["tech", "startup", "startups", "hackathon", "coding", "developers", "ai", "founders"]],
  ["networking", "Networking", svg(L.Handshake as Node), "business", ["networking", "mixer", "meetup", "career", "job fair", "jobs", "recruiting"]],
  ["class", "Class", svg(L.GraduationCap as Node), "business", ["class", "workshop", "seminar", "course", "lesson", "training", "study"]],
  ["book", "Book club", svg(L.BookOpen as Node), "hangout", ["book", "books", "book club", "reading", "library", "writing"]],
  ["briefcase", "Business", svg(L.Briefcase as Node), "business", ["business", "professional", "entrepreneur", "entrepreneurs"]],
  // hang out & culture
  ["games", "Board games", svg(L.Dice5 as Node), "hangout", ["board game", "board games", "game night", "games", "catan", "cards", "poker", "trivia", "bingo", "loteria", "lotería"]],
  ["gaming", "Video games", svg(L.Gamepad2 as Node), "hangout", ["video games", "gaming", "esports", "smash", "fortnite", "lan", "xbox", "playstation", "nintendo"]],
  ["movie", "Movie", svg(L.Clapperboard as Node), "hangout", ["movie", "movies", "film", "cinema", "screening", "watch party"]],
  ["art", "Art", svg(L.Palette as Node), "hangout", ["art", "painting", "gallery", "mural", "craft", "crafts", "pottery", "sip and paint"]],
  ["photo", "Photography", svg(L.Camera as Node), "hangout", ["photo", "photography", "photoshoot", "photo walk"]],
  ["theater", "Theater", svg(L.Drama as Node), "hangout", ["theater", "theatre", "play", "musical", "improv", "drag"]],
  ["party", "Party", svg(L.PartyPopper as Node), "nightlife", ["party", "fiesta", "dance", "dancing", "salsa", "bachata", "cumbia", "nye", "fiesta"]],
  ["outdoors", "Picnic", svg(L.Trees as Node), "hangout", ["picnic", "park", "garden", "outdoors", "nature"]],
  ["camping", "Camping", svg(L.Tent as Node), "hangout", ["camping", "camp", "campfire", "bonfire"]],
  ["sunset", "Sunset", svg(L.Sunset as Node), "hangout", ["sunset", "rooftop", "sunrise", "golden hour", "patio"]],
  ["beach", "Beach", svg(L.TreePalm as Node), "hangout", ["beach", "tropical", "luau", "pool party"]],
  ["pets", "Pets", svg(L.Dog as Node), "hangout", ["dog", "dogs", "puppy", "pets", "pet", "cat", "cats", "adoption"]],
  ["volunteer", "Volunteering", svg(L.HeartHandshake as Node), "other", ["volunteer", "volunteering", "charity", "fundraiser", "cleanup", "donation", "drive", "nonprofit"]],
  ["worship", "Faith", svg(L.Church as Node), "other", ["church", "worship", "prayer", "bible", "service", "faith", "mass"]],
  ["family", "Family", svg(L.Baby as Node), "other", ["kids", "family", "baby", "children", "toddler", "parents"]],
  ["car", "Cars", svg(L.CarFront as Node), "carshow", ["car", "cars", "car show", "car meet", "cars and coffee", "lowrider", "lowriders", "jdm", "classic", "classics", "truck meet", "auto", "motor"]],
  ["night", "Night out", svg(L.Moon as Node), "nightlife", ["night out", "nightlife", "late night", "after party"]],
  ["hangout", "Hang out", svg(L.Users as Node), "hangout", ["hang", "hang out", "hangout", "social", "friends", "chill", "kickback"]],
  ["sparkles", "Something new", svg(L.Sparkles as Node), "other", []],
];

export const EVENT_ICONS: EventIconDef[] = DEFS.map(([key, label, path, category, words]) => ({ key, label, path, category, words }));
const BY_KEY = new Map(EVENT_ICONS.map((d) => [d.key, d]));

const DEFAULT_FOR: Record<Category, string> = {
  sports: "trophy", concert: "music", food: "food", business: "briefcase", hangout: "hangout",
  carshow: "car", coffee: "coffee", nightlife: "cocktail", other: "sparkles",
};

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const hits = (text: string, word: string) =>
  new RegExp(`(^|[^\\p{L}\\p{N}])${escape(word)}(s|es)?(?=$|[^\\p{L}\\p{N}])`, "iu").test(text);

type IconInput = { category: Category; title?: string; tags?: string[]; description?: string };

// Picks the picture that best fits the title and keywords, leaning toward the event's type.
export function suggestIcon(e: IconInput): EventIconDef {
  const title = (e.title ?? "").toLowerCase();
  const tags = (e.tags ?? []).join(" | ").toLowerCase();
  const desc = (e.description ?? "").toLowerCase();
  let best: EventIconDef | null = null;
  let bestScore = 0;
  for (const d of EVENT_ICONS) {
    let s = 0;
    for (const w of d.words) {
      if (hits(title, w)) s += 3;
      if (tags && hits(tags, w)) s += 2;
      if (desc && hits(desc, w)) s += 0.5;
    }
    if (s > 0 && d.category === e.category) s += 2;
    if (s > bestScore) { best = d; bestScore = s; }
  }
  return best ?? BY_KEY.get(DEFAULT_FOR[e.category])!;
}

export function eventIcon(e: IconInput & { icon?: string | null }): EventIconDef {
  return (e.icon && BY_KEY.get(e.icon)) || suggestIcon(e);
}

export function iconByKey(key: string) {
  return BY_KEY.get(key) ?? null;
}
