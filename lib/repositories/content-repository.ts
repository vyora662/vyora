import type {
  Content,
  Drama,
  Episode,
  Genre,
  Query,
  Season,
  ShortFilm,
} from "@/types/content";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { demoContentRepository } from "./demo-content-repository";
import { supabaseContentRepository } from "./supabase-content-repository";

export interface PaginationOptions {
  limit?: number;
  offset?: number;
  sort?: "newest" | "popular";
}

export interface AsyncContentRepository {
  getAllDramas(opts?: PaginationOptions): Promise<Drama[]>;
  getDramaBySlug(slug: string): Promise<Drama | null>;
  getDramaById(id: string): Promise<Drama | null>;
  getSeasons(dramaId: string): Promise<Season[]>;
  getEpisodesByDrama(dramaId: string): Promise<Episode[]>;
  getEpisodesBySeason(seasonId: string): Promise<Episode[]>;
  getEpisodeById(id: string): Promise<Episode | null>;
  getAllFilms(opts?: PaginationOptions): Promise<ShortFilm[]>;
  getFilmBySlug(slug: string): Promise<ShortFilm | null>;
  getAllGenres(): Promise<Genre[]>;
  getGenreBySlug(slug: string): Promise<Genre | null>;
  getFeaturedContent(): Promise<Content[]>;
  getTrendingContent(): Promise<Content[]>;
  getContentByGenre(genre: string): Promise<Content[]>;
  searchContent(query?: Query & PaginationOptions): Promise<Content[]>;
  getRelatedContent(current: Content, limit?: number): Promise<Content[]>;
}

export function getContentRepository(): AsyncContentRepository {
  if (isSupabaseConfigured()) {
    return supabaseContentRepository;
  }
  return demoContentRepository;
}
