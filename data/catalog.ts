import { items, genres as names } from "../lib/data";
import type { Drama, Episode, Genre, Season, ShortFilm } from "../types/content";

const base = (i: (typeof items)[number], n: number) => ({ ...i, genres: [i.genre], poster: null, backdrop: null, releaseYear: Number(i.releaseDate.slice(0, 4)), featured: n < 3, trending: n < 4, createdAt: i.releaseDate });

export const dramas: Drama[] = items.filter((i) => i.type === "drama").map((i, n) => ({ ...base(i, n), type: "drama", status: n % 2 ? "completed" : "ongoing", totalSeasons: n < 3 ? 3 : 1, totalEpisodes: i.episodes ?? 0 }));
export const films: ShortFilm[] = items.filter((i) => i.type === "film").map((i, n) => ({ ...base(i, n), type: "film", duration: i.minutes, videoUrl: null }));
export const seasons: Season[] = dramas.flatMap((d) => Array.from({ length: d.totalSeasons }, (_, s) => ({ id: `${d.id}-s${s + 1}`, dramaId: d.id, seasonNumber: s + 1, title: `Season ${s + 1}`, description: `Season ${s + 1} of ${d.title}.` })));
export const episodes: Episode[] = dramas.flatMap((d, n) => seasons.filter((s) => s.dramaId === d.id).flatMap((s) => {
  // the first drama gets one extra unpublished episode to exercise the guard
  const count = d.totalEpisodes / d.totalSeasons + (n === 0 && s.seasonNumber === 3 ? 1 : 0);
  return Array.from({ length: count }, (_, e) => ({ id: `${s.id}-e${e + 1}`, dramaId: d.id, seasonId: s.id, episodeNumber: e + 1, title: `Episode ${e + 1}`, description: `${d.title}, season ${s.seasonNumber}, part ${e + 1} (demo text).`, thumbnail: null, duration: d.minutes, videoUrl: null, releaseDate: d.releaseDate, isPublished: !(n === 0 && s.seasonNumber === 3 && e === count - 1) }));
}));
export const genres: Genre[] = names.map((name, n) => ({ id: `genre-${n + 1}`, name, slug: name.toLowerCase().replaceAll(" ", "-"), description: `${name} stories from the VYORA demo catalog.`, thumbnail: null }));
