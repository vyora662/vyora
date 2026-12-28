export const genres = ["Romance","Comedy","Horror","Thriller","Action","Fantasy","Mystery","Slice of Life"] as const;
export type Item = { id: string; slug: string; title: string; description: string; genre: string; type: "drama" | "film"; episodes?: number; minutes: number; releaseDate: string; rating: number; hue: number };

// "Title|premise", all original demo content
const dramas = ["Paper Moon Promise|Two strangers keep a vow written on a lantern","The Ninth Floor|A lift stops at a floor that does not exist","Borrowed Summer|A chef fakes a marriage to save a diner","Glass Harbor|A diver finds her own name on a wreck","Crown of Embers|A baker inherits a kingdom of fire spirits","Last Signal|A night courier receives tomorrow's messages","Roommate Rules|Four friends, one bathroom, endless treaties","Velvet Alibi|A stylist is the only witness to a vanishing","Iron Petals|A florist returns to the ring","Rain on Line 4|Commuters fall in love one station at a time","The Quiet Heir|A will names a child nobody remembers","Kite District|Neighbors fight to keep their rooftops"];
const films = ["Blue Hour|A photographer chases one final frame","Knock Twice|The door answers back","Extra Sambal|A food stall duel gets personal","Orbit of Us|Old friends meet under a meteor shower","The Umbrella Thief|A clerk tracks a very polite criminal","Seven Minutes North|A driver races a closing bridge","Moss and Stars|A girl maps a hidden forest","Unsent|A postman opens the wrong memory","Second Take|An actor cannot stop saying yes","Lighthouse Radio|A voice guides boats that sank","Small Victories|A grandfather learns to skate","Echo Market|Secrets are sold by weight"];
const dg = [0,2,0,6,5,3,1,6,4,0,3,7], fg = [7,2,1,0,6,4,5,3,1,2,7,5];

const make = (list: string[], g: number[], type: Item["type"]): Item[] => list.map((s, i) => {
  const [title, description] = s.split("|");
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return { id: `${type}-${i + 1}`, slug, title, description: description + ".", genre: genres[g[i]], type,
    episodes: type === "drama" ? (i < 3 ? 15 : 8 + (i % 5) * 4) : undefined, minutes: type === "drama" ? 3 + (i % 3) : 9 + i,
    releaseDate: `2026-${String(12 - i).padStart(2, "0")}-05`, rating: 4 + (i % 9) / 10, hue: (i * 47 + (type === "film" ? 200 : 260)) % 360 };
});
export const items: Item[] = [...make(dramas, dg, "drama"), ...make(films, fg, "film")];
export const bySlug = (slug: string) => items.find((i) => i.slug === slug);
export const meta = (i: Item) => i.type === "drama" ? `${i.episodes} episodes` : `${i.minutes} min`;
export const search = (q: string) => { const t = q.trim().toLowerCase(); return t ? items.filter((i) => `${i.title} ${i.genre}`.toLowerCase().includes(t)) : []; };
