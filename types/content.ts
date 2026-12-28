import type { Item } from "../lib/data";

type Extra = { genres: string[]; poster: string | null; backdrop: string | null; releaseYear: number; featured: boolean; trending: boolean; createdAt: string };
export type Drama = Item & Extra & { type: "drama"; status: "ongoing" | "completed"; totalSeasons: number; totalEpisodes: number };
export type ShortFilm = Item & Extra & { type: "film"; duration: number; videoUrl: string | null };
export type Content = Drama | ShortFilm;
export type Season = { id: string; dramaId: string; seasonNumber: number; title: string; description: string };
export type Episode = { id: string; dramaId: string; seasonId: string; episodeNumber: number; title: string; description: string; thumbnail: string | null; duration: number; videoUrl: string | null; releaseDate: string; isPublished: boolean };
export type Genre = { id: string; name: string; slug: string; description: string; thumbnail: string | null };
export type Query = { text?: string; genre?: string; type?: Content["type"]; featured?: boolean; trending?: boolean; sort?: "newest" | "popular" };
