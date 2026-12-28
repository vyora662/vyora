import * as demo from "../data/catalog";
import type { Content, Drama, Episode, Genre, Query, Season, ShortFilm } from "../types/content";

// Phase 4: add a Supabase implementation of this interface (methods will become async).
export interface ContentRepository { dramas(): Drama[]; films(): ShortFilm[]; seasons(): Season[]; episodes(): Episode[]; genres(): Genre[] }
export const DemoContentRepository: ContentRepository = { dramas: () => demo.dramas, films: () => demo.films, seasons: () => demo.seasons, episodes: () => demo.episodes, genres: () => demo.genres };
const repo = DemoContentRepository;

export const getAllDramas = () => repo.dramas();
export const getAllFilms = () => repo.films();
export const getAllGenres = () => repo.genres();
export const getDramaById = (id: string) => repo.dramas().find((d) => d.id === id);
export const getDramaBySlug = (slug: string) => repo.dramas().find((d) => d.slug === slug);
export const getFilmBySlug = (slug: string) => repo.films().find((f) => f.slug === slug);
export const getGenreBySlug = (slug: string) => repo.genres().find((g) => g.slug === slug);
export const getSeasons = (dramaId: string) => repo.seasons().filter((s) => s.dramaId === dramaId);
// published only, in season then episode order
export const getEpisodesByDrama = (dramaId: string) => getSeasons(dramaId).flatMap((s) => getEpisodesBySeason(s.id));
export const getEpisodesBySeason = (seasonId: string) => repo.episodes().filter((e) => e.seasonId === seasonId && e.isPublished);
export const getEpisodeById = (id: string) => repo.episodes().find((e) => e.id === id && e.isPublished);

export function searchContent({ text, genre, type, featured, trending, sort }: Query = {}): Content[] {
  const t = text?.trim().toLowerCase();
  const list = [...repo.dramas(), ...repo.films()].filter((c) =>
    (!t || `${c.title} ${c.genres.join(" ")}`.toLowerCase().includes(t)) && (!genre || c.genres.includes(genre)) &&
    (!type || c.type === type) && (!featured || c.featured) && (!trending || c.trending));
  if (sort === "newest") list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (sort === "popular") list.sort((a, b) => b.rating - a.rating); // demo rating stands in for popularity
  return list;
}
export const getFeaturedContent = () => searchContent({ featured: true });
export const getTrendingContent = () => searchContent({ trending: true });
export const getContentByGenre = (genre: string) => searchContent({ genre });
export function getRelatedContent(current: Content, limit = 6) {
  const shared = (c: Content) => c.genres.filter((g) => current.genres.includes(g)).length;
  return searchContent({ type: current.type }).filter((c) => c.id !== current.id).sort((a, b) => shared(b) - shared(a)).slice(0, limit);
}
