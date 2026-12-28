import { createClient } from "@/lib/supabase/server";
import type { Content, Drama, Episode, Genre, Query, Season, ShortFilm } from "@/types/content";
import type { AsyncContentRepository, PaginationOptions } from "./content-repository";

interface DbDramaRow {
  id: string;
  title: string;
  slug: string;
  description: string;
  poster_url: string | null;
  backdrop_url: string | null;
  release_year: number;
  rating: number | string;
  status: string;
  featured: boolean;
  trending: boolean;
  published_at: string | null;
  created_at: string;
  drama_genres?: { genres: { name: string } | null }[];
}

interface DbFilmRow {
  id: string;
  title: string;
  slug: string;
  description: string;
  poster_url: string | null;
  backdrop_url: string | null;
  release_year: number;
  duration_seconds: number;
  rating: number | string;
  video_url: string | null;
  status: string;
  featured: boolean;
  trending: boolean;
  published_at: string | null;
  created_at: string;
  film_genres?: { genres: { name: string } | null }[];
}

function hueFromSlug(slug: string): number {
  let hash = 0;
  for (let i = 0; i < slug.length; i += 1) {
    hash = (hash * 31 + slug.charCodeAt(i)) % 360;
  }
  return hash;
}

function mapDrama(row: DbDramaRow): Drama {
  const genres =
    row.drama_genres?.map((g) => g.genres?.name).filter((n): n is string => Boolean(n)) ?? [];
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    genre: genres[0] ?? "Drama",
    genres: genres.length ? genres : ["Drama"],
    type: "drama",
    episodes: 1,
    minutes: 5,
    releaseDate: (row.published_at ?? row.created_at).slice(0, 10),
    rating: Number(row.rating) || 4.5,
    hue: hueFromSlug(row.slug),
    poster: row.poster_url,
    backdrop: row.backdrop_url,
    releaseYear: row.release_year,
    featured: row.featured,
    trending: row.trending,
    createdAt: row.created_at,
    status: row.status === "completed" ? "completed" : "ongoing",
    totalSeasons: 1,
    totalEpisodes: 1,
  };
}

function mapFilm(row: DbFilmRow): ShortFilm {
  const genres =
    row.film_genres?.map((g) => g.genres?.name).filter((n): n is string => Boolean(n)) ?? [];
  const mins = Math.max(1, Math.round(row.duration_seconds / 60));
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    genre: genres[0] ?? "Short Film",
    genres: genres.length ? genres : ["Short Film"],
    type: "film",
    minutes: mins,
    duration: mins,
    videoUrl: row.video_url,
    releaseDate: (row.published_at ?? row.created_at).slice(0, 10),
    rating: Number(row.rating) || 4.5,
    hue: hueFromSlug(row.slug),
    poster: row.poster_url,
    backdrop: row.backdrop_url,
    releaseYear: row.release_year,
    featured: row.featured,
    trending: row.trending,
    createdAt: row.created_at,
  };
}

export const supabaseContentRepository: AsyncContentRepository = {
  async getAllDramas(opts?: PaginationOptions): Promise<Drama[]> {
    const supabase = await createClient();
    if (!supabase) return [];

    let query = supabase
      .from("dramas")
      .select("*, drama_genres(genres(name))")
      .in("status", ["ongoing", "completed"])
      .not("published_at", "is", null);

    if (opts?.sort === "popular") {
      query = query.order("rating", { ascending: false });
    } else {
      query = query.order("created_at", { ascending: false });
    }

    if (opts?.limit) {
      const from = opts.offset ?? 0;
      query = query.range(from, from + opts.limit - 1);
    }

    const { data, error } = await query;
    if (error || !data) return [];
    return (data as DbDramaRow[]).map(mapDrama);
  },

  async getDramaBySlug(slug: string): Promise<Drama | null> {
    const supabase = await createClient();
    if (!supabase) return null;

    const { data, error } = await supabase
      .from("dramas")
      .select("*, drama_genres(genres(name))")
      .eq("slug", slug)
      .in("status", ["ongoing", "completed"])
      .not("published_at", "is", null)
      .maybeSingle();

    if (error || !data) return null;
    return mapDrama(data as DbDramaRow);
  },

  async getDramaById(id: string): Promise<Drama | null> {
    const supabase = await createClient();
    if (!supabase) return null;

    const { data, error } = await supabase
      .from("dramas")
      .select("*, drama_genres(genres(name))")
      .eq("id", id)
      .in("status", ["ongoing", "completed"])
      .not("published_at", "is", null)
      .maybeSingle();

    if (error || !data) return null;
    return mapDrama(data as DbDramaRow);
  },

  async getSeasons(dramaId: string): Promise<Season[]> {
    const supabase = await createClient();
    if (!supabase) return [];

    const { data, error } = await supabase
      .from("seasons")
      .select("*")
      .eq("drama_id", dramaId)
      .order("season_number", { ascending: true });

    if (error || !data) return [];
    return data.map((s) => ({
      id: s.id,
      dramaId: s.drama_id,
      seasonNumber: s.season_number,
      title: s.title,
      description: s.description ?? "",
    }));
  },

  async getEpisodesByDrama(dramaId: string): Promise<Episode[]> {
    const supabase = await createClient();
    if (!supabase) return [];

    const { data, error } = await supabase
      .from("episodes")
      .select("*")
      .eq("drama_id", dramaId)
      .eq("is_published", true)
      .order("episode_number", { ascending: true });

    if (error || !data) return [];
    return data.map((e) => ({
      id: e.id,
      dramaId: e.drama_id,
      seasonId: e.season_id,
      episodeNumber: e.episode_number,
      title: e.title,
      description: e.description ?? "",
      thumbnail: e.thumbnail_url,
      duration: Math.max(1, Math.round(e.duration_seconds / 60)),
      videoUrl: e.video_url,
      releaseDate: (e.published_at ?? e.created_at).slice(0, 10),
      isPublished: e.is_published,
    }));
  },

  async getEpisodesBySeason(seasonId: string): Promise<Episode[]> {
    const supabase = await createClient();
    if (!supabase) return [];

    const { data, error } = await supabase
      .from("episodes")
      .select("*")
      .eq("season_id", seasonId)
      .eq("is_published", true)
      .order("episode_number", { ascending: true });

    if (error || !data) return [];
    return data.map((e) => ({
      id: e.id,
      dramaId: e.drama_id,
      seasonId: e.season_id,
      episodeNumber: e.episode_number,
      title: e.title,
      description: e.description ?? "",
      thumbnail: e.thumbnail_url,
      duration: Math.max(1, Math.round(e.duration_seconds / 60)),
      videoUrl: e.video_url,
      releaseDate: (e.published_at ?? e.created_at).slice(0, 10),
      isPublished: e.is_published,
    }));
  },

  async getEpisodeById(id: string): Promise<Episode | null> {
    const supabase = await createClient();
    if (!supabase) return null;

    const { data, error } = await supabase
      .from("episodes")
      .select("*")
      .eq("id", id)
      .eq("is_published", true)
      .maybeSingle();

    if (error || !data) return null;
    return {
      id: data.id,
      dramaId: data.drama_id,
      seasonId: data.season_id,
      episodeNumber: data.episode_number,
      title: data.title,
      description: data.description ?? "",
      thumbnail: data.thumbnail_url,
      duration: Math.max(1, Math.round(data.duration_seconds / 60)),
      videoUrl: data.video_url,
      releaseDate: (data.published_at ?? data.created_at).slice(0, 10),
      isPublished: data.is_published,
    };
  },

  async getAllFilms(opts?: PaginationOptions): Promise<ShortFilm[]> {
    const supabase = await createClient();
    if (!supabase) return [];

    let query = supabase
      .from("films")
      .select("*, film_genres(genres(name))")
      .eq("status", "published")
      .not("published_at", "is", null);

    if (opts?.sort === "popular") {
      query = query.order("rating", { ascending: false });
    } else {
      query = query.order("created_at", { ascending: false });
    }

    if (opts?.limit) {
      const from = opts.offset ?? 0;
      query = query.range(from, from + opts.limit - 1);
    }

    const { data, error } = await query;
    if (error || !data) return [];
    return (data as DbFilmRow[]).map(mapFilm);
  },

  async getFilmBySlug(slug: string): Promise<ShortFilm | null> {
    const supabase = await createClient();
    if (!supabase) return null;

    const { data, error } = await supabase
      .from("films")
      .select("*, film_genres(genres(name))")
      .eq("slug", slug)
      .eq("status", "published")
      .not("published_at", "is", null)
      .maybeSingle();

    if (error || !data) return null;
    return mapFilm(data as DbFilmRow);
  },

  async getAllGenres(): Promise<Genre[]> {
    const supabase = await createClient();
    if (!supabase) return [];

    const { data, error } = await supabase
      .from("genres")
      .select("*")
      .order("name", { ascending: true });

    if (error || !data) return [];
    return data.map((g) => ({
      id: g.id,
      name: g.name,
      slug: g.slug,
      description: g.description ?? "",
      thumbnail: g.thumbnail_url,
    }));
  },

  async getGenreBySlug(slug: string): Promise<Genre | null> {
    const supabase = await createClient();
    if (!supabase) return null;

    const { data, error } = await supabase
      .from("genres")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();

    if (error || !data) return null;
    return {
      id: data.id,
      name: data.name,
      slug: data.slug,
      description: data.description ?? "",
      thumbnail: data.thumbnail_url,
    };
  },

  async getFeaturedContent(): Promise<Content[]> {
    const [dramas, films] = await Promise.all([this.getAllDramas(), this.getAllFilms()]);
    return [...dramas, ...films].filter((c) => c.featured);
  },

  async getTrendingContent(): Promise<Content[]> {
    const [dramas, films] = await Promise.all([this.getAllDramas(), this.getAllFilms()]);
    return [...dramas, ...films].filter((c) => c.trending);
  },

  async getContentByGenre(genre: string): Promise<Content[]> {
    const [dramas, films] = await Promise.all([this.getAllDramas(), this.getAllFilms()]);
    const target = genre.toLowerCase();
    return [...dramas, ...films].filter((c) =>
      c.genres.some((g) => g.toLowerCase() === target),
    );
  },

  async searchContent(query: Query & PaginationOptions = {}): Promise<Content[]> {
    const [dramas, films] = await Promise.all([
      query.type === "film" ? Promise.resolve([]) : this.getAllDramas(),
      query.type === "drama" ? Promise.resolve([]) : this.getAllFilms(),
    ]);

    const t = query.text?.trim().toLowerCase();
    const list = [...dramas, ...films].filter(
      (c) =>
        (!t || `${c.title} ${c.genres.join(" ")}`.toLowerCase().includes(t)) &&
        (!query.genre || c.genres.includes(query.genre)) &&
        (!query.featured || c.featured) &&
        (!query.trending || c.trending),
    );

    if (query.sort === "newest") list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (query.sort === "popular") list.sort((a, b) => b.rating - a.rating);

    const offset = query.offset ?? 0;
    const limit = query.limit ?? list.length;
    return list.slice(offset, offset + limit);
  },

  async getRelatedContent(current: Content, limit = 6): Promise<Content[]> {
    const pool =
      current.type === "drama" ? await this.getAllDramas() : await this.getAllFilms();
    const shared = (c: Content) => c.genres.filter((g) => current.genres.includes(g)).length;
    return pool
      .filter((c) => c.id !== current.id)
      .sort((a, b) => shared(b) - shared(a))
      .slice(0, limit);
  },
};
