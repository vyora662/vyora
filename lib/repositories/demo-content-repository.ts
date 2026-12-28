import * as demo from "@/data/catalog";
import type { Content, Drama, Episode, Genre, Query, Season, ShortFilm } from "@/types/content";
import type { AsyncContentRepository, PaginationOptions } from "./content-repository";

function paginate<T>(list: T[], opts?: PaginationOptions): T[] {
  const offset = opts?.offset ?? 0;
  const limit = opts?.limit ?? list.length;
  return list.slice(offset, offset + limit);
}

export const demoContentRepository: AsyncContentRepository = {
  async getAllDramas(opts) {
    const list = [...demo.dramas];
    if (opts?.sort === "newest") list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (opts?.sort === "popular") list.sort((a, b) => b.rating - a.rating);
    return paginate(list, opts);
  },

  async getDramaBySlug(slug: string): Promise<Drama | null> {
    return demo.dramas.find((d) => d.slug === slug) ?? null;
  },

  async getDramaById(id: string): Promise<Drama | null> {
    return demo.dramas.find((d) => d.id === id) ?? null;
  },

  async getSeasons(dramaId: string): Promise<Season[]> {
    return demo.seasons.filter((s) => s.dramaId === dramaId);
  },

  async getEpisodesByDrama(dramaId: string): Promise<Episode[]> {
    const seasons = demo.seasons.filter((s) => s.dramaId === dramaId);
    return seasons.flatMap((s) =>
      demo.episodes.filter((e) => e.seasonId === s.id && e.isPublished),
    );
  },

  async getEpisodesBySeason(seasonId: string): Promise<Episode[]> {
    return demo.episodes.filter((e) => e.seasonId === seasonId && e.isPublished);
  },

  async getEpisodeById(id: string): Promise<Episode | null> {
    return demo.episodes.find((e) => e.id === id && e.isPublished) ?? null;
  },

  async getAllFilms(opts) {
    const list = [...demo.films];
    if (opts?.sort === "newest") list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (opts?.sort === "popular") list.sort((a, b) => b.rating - a.rating);
    return paginate(list, opts);
  },

  async getFilmBySlug(slug: string): Promise<ShortFilm | null> {
    return demo.films.find((f) => f.slug === slug) ?? null;
  },

  async getAllGenres(): Promise<Genre[]> {
    return demo.genres;
  },

  async getGenreBySlug(slug: string): Promise<Genre | null> {
    return demo.genres.find((g) => g.slug === slug) ?? null;
  },

  async getFeaturedContent(): Promise<Content[]> {
    return [...demo.dramas, ...demo.films].filter((c) => c.featured);
  },

  async getTrendingContent(): Promise<Content[]> {
    return [...demo.dramas, ...demo.films].filter((c) => c.trending);
  },

  async getContentByGenre(genre: string): Promise<Content[]> {
    return [...demo.dramas, ...demo.films].filter((c) => c.genres.includes(genre));
  },

  async searchContent(query: Query & PaginationOptions = {}): Promise<Content[]> {
    const t = query.text?.trim().toLowerCase();
    const list = [...demo.dramas, ...demo.films].filter(
      (c) =>
        (!t || `${c.title} ${c.genres.join(" ")}`.toLowerCase().includes(t)) &&
        (!query.genre || c.genres.includes(query.genre)) &&
        (!query.type || c.type === query.type) &&
        (!query.featured || c.featured) &&
        (!query.trending || c.trending),
    );
    if (query.sort === "newest") list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (query.sort === "popular") list.sort((a, b) => b.rating - a.rating);
    return paginate(list, query);
  },

  async getRelatedContent(current: Content, limit = 6): Promise<Content[]> {
    const shared = (c: Content) => c.genres.filter((g) => current.genres.includes(g)).length;
    return [...demo.dramas, ...demo.films]
      .filter((c) => c.type === current.type && c.id !== current.id)
      .sort((a, b) => shared(b) - shared(a))
      .slice(0, limit);
  },
};
