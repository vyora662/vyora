"use server";

import { revalidatePath } from "next/cache";
import { requireAdminUser } from "@/lib/auth/server";
import { createClient } from "@/lib/supabase/server";

export type ActionResult = { ok: boolean; error?: string; message?: string };

const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

async function getAdminSupabase() {
  await requireAdminUser();
  const supabase = await createClient();
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
}

function revalidateCatalog(slug?: string) {
  revalidatePath("/");
  revalidatePath("/explore");
  revalidatePath("/search");
  revalidatePath("/admin");
  if (slug) {
    revalidatePath(`/drama/${slug}`);
    revalidatePath(`/film/${slug}`);
    revalidatePath(`/watch/${slug}`);
  }
}

export async function saveDramaAction(input: {
  id?: string;
  title: string;
  slug: string;
  description: string;
  releaseYear: number;
  status: "draft" | "ongoing" | "completed" | "archived";
  featured: boolean;
  trending: boolean;
  posterUrl?: string | null;
  genreIds: string[];
}): Promise<ActionResult> {
  try {
    const supabase = await getAdminSupabase();
    if (!input.title.trim()) return { ok: false, error: "Title is required." };
    if (!SLUG_RE.test(input.slug)) {
      return { ok: false, error: "Slug must use lowercase letters, numbers, and hyphens." };
    }

    const publishedAt =
      input.status === "ongoing" || input.status === "completed"
        ? new Date().toISOString()
        : null;

    let dramaId = input.id;
    if (dramaId) {
      const { error } = await supabase
        .from("dramas")
        .update({
          title: input.title.trim(),
          slug: input.slug.trim(),
          description: input.description.trim(),
          release_year: input.releaseYear,
          status: input.status,
          featured: input.featured,
          trending: input.trending,
          poster_url: input.posterUrl ?? null,
          published_at: publishedAt,
        })
        .eq("id", dramaId);
      if (error) return { ok: false, error: error.message };
    } else {
      const { data, error } = await supabase
        .from("dramas")
        .insert({
          title: input.title.trim(),
          slug: input.slug.trim(),
          description: input.description.trim(),
          release_year: input.releaseYear,
          status: input.status,
          featured: input.featured,
          trending: input.trending,
          poster_url: input.posterUrl ?? null,
          published_at: publishedAt,
        })
        .select("id")
        .single();
      if (error || !data) return { ok: false, error: error?.message ?? "Failed to create drama." };
      dramaId = data.id;
    }

    await supabase.from("drama_genres").delete().eq("drama_id", dramaId);
    if (input.genreIds.length > 0) {
      await supabase
        .from("drama_genres")
        .insert(input.genreIds.map((genre_id) => ({ drama_id: dramaId, genre_id })));
    }

    revalidateCatalog(input.slug);
    return { ok: true, message: input.id ? "Drama updated." : "Drama created." };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Unauthorized" };
  }
}

export async function toggleDramaPublishAction(
  id: string,
  publish: boolean,
): Promise<ActionResult> {
  try {
    const supabase = await getAdminSupabase();
    const { error } = await supabase
      .from("dramas")
      .update({
        status: publish ? "ongoing" : "draft",
        published_at: publish ? new Date().toISOString() : null,
      })
      .eq("id", id);
    if (error) return { ok: false, error: error.message };
    revalidateCatalog();
    return { ok: true, message: publish ? "Drama published." : "Drama unpublished." };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Unauthorized" };
  }
}

export async function deleteDramaAction(id: string): Promise<ActionResult> {
  try {
    const supabase = await getAdminSupabase();
    const { error } = await supabase.from("dramas").delete().eq("id", id);
    if (error) return { ok: false, error: error.message };
    revalidateCatalog();
    return { ok: true, message: "Drama deleted." };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Unauthorized" };
  }
}

export async function saveSeasonAction(input: {
  id?: string;
  dramaId: string;
  seasonNumber: number;
  title: string;
  description: string;
}): Promise<ActionResult> {
  try {
    const supabase = await getAdminSupabase();
    if (!input.dramaId) return { ok: false, error: "Select a drama first." };
    if (input.seasonNumber < 1) return { ok: false, error: "Season number must be >= 1." };

    if (input.id) {
      const { error } = await supabase
        .from("seasons")
        .update({
          season_number: input.seasonNumber,
          title: input.title.trim() || `Season ${input.seasonNumber}`,
          description: input.description.trim(),
        })
        .eq("id", input.id);
      if (error) return { ok: false, error: error.message };
    } else {
      const { error } = await supabase.from("seasons").insert({
        drama_id: input.dramaId,
        season_number: input.seasonNumber,
        title: input.title.trim() || `Season ${input.seasonNumber}`,
        description: input.description.trim(),
      });
      if (error) return { ok: false, error: error.message };
    }

    revalidateCatalog();
    return { ok: true, message: input.id ? "Season updated." : "Season created." };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Unauthorized" };
  }
}

export async function deleteSeasonAction(id: string): Promise<ActionResult> {
  try {
    const supabase = await getAdminSupabase();
    const { error } = await supabase.from("seasons").delete().eq("id", id);
    if (error) return { ok: false, error: error.message };
    revalidateCatalog();
    return { ok: true, message: "Season deleted." };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Unauthorized" };
  }
}

export async function saveEpisodeAction(input: {
  id?: string;
  dramaId: string;
  seasonId: string;
  episodeNumber: number;
  title: string;
  description: string;
  durationSeconds: number;
  videoProvider: string;
  videoAssetId?: string | null;
  videoUrl?: string | null;
  thumbnailUrl?: string | null;
  isPublished: boolean;
}): Promise<ActionResult> {
  try {
    const supabase = await getAdminSupabase();
    if (!input.dramaId || !input.seasonId) {
      return { ok: false, error: "Drama and season are required." };
    }
    if (input.durationSeconds <= 0) {
      return { ok: false, error: "Duration must be positive." };
    }

    const payload = {
      drama_id: input.dramaId,
      season_id: input.seasonId,
      episode_number: input.episodeNumber,
      title: input.title.trim(),
      description: input.description.trim(),
      duration_seconds: input.durationSeconds,
      video_provider: input.videoProvider.trim() || "external",
      video_asset_id: input.videoAssetId?.trim() || null,
      video_url: input.videoUrl?.trim() || null,
      thumbnail_url: input.thumbnailUrl?.trim() || null,
      is_published: input.isPublished,
      published_at: input.isPublished ? new Date().toISOString() : null,
    };

    if (input.id) {
      const { error } = await supabase.from("episodes").update(payload).eq("id", input.id);
      if (error) return { ok: false, error: error.message };
    } else {
      const { error } = await supabase.from("episodes").insert(payload);
      if (error) return { ok: false, error: error.message };
    }

    revalidateCatalog();
    return { ok: true, message: input.id ? "Episode updated." : "Episode created." };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Unauthorized" };
  }
}

export async function deleteEpisodeAction(id: string): Promise<ActionResult> {
  try {
    const supabase = await getAdminSupabase();
    const { error } = await supabase.from("episodes").delete().eq("id", id);
    if (error) return { ok: false, error: error.message };
    revalidateCatalog();
    return { ok: true, message: "Episode deleted." };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Unauthorized" };
  }
}

export async function saveFilmAction(input: {
  id?: string;
  title: string;
  slug: string;
  description: string;
  releaseYear: number;
  durationSeconds: number;
  videoProvider: string;
  videoAssetId?: string | null;
  videoUrl?: string | null;
  posterUrl?: string | null;
  status: "draft" | "published" | "archived";
  featured: boolean;
  trending: boolean;
  genreIds: string[];
}): Promise<ActionResult> {
  try {
    const supabase = await getAdminSupabase();
    if (!input.title.trim()) return { ok: false, error: "Title is required." };
    if (!SLUG_RE.test(input.slug)) {
      return { ok: false, error: "Slug must use lowercase letters, numbers, and hyphens." };
    }
    if (input.durationSeconds <= 0) {
      return { ok: false, error: "Duration must be positive." };
    }

    const payload = {
      title: input.title.trim(),
      slug: input.slug.trim(),
      description: input.description.trim(),
      release_year: input.releaseYear,
      duration_seconds: input.durationSeconds,
      video_provider: input.videoProvider.trim() || "external",
      video_asset_id: input.videoAssetId?.trim() || null,
      video_url: input.videoUrl?.trim() || null,
      poster_url: input.posterUrl ?? null,
      status: input.status,
      featured: input.featured,
      trending: input.trending,
      published_at: input.status === "published" ? new Date().toISOString() : null,
    };

    let filmId = input.id;
    if (filmId) {
      const { error } = await supabase.from("films").update(payload).eq("id", filmId);
      if (error) return { ok: false, error: error.message };
    } else {
      const { data, error } = await supabase.from("films").insert(payload).select("id").single();
      if (error || !data) return { ok: false, error: error?.message ?? "Failed to create film." };
      filmId = data.id;
    }

    await supabase.from("film_genres").delete().eq("film_id", filmId);
    if (input.genreIds.length > 0) {
      await supabase
        .from("film_genres")
        .insert(input.genreIds.map((genre_id) => ({ film_id: filmId, genre_id })));
    }

    revalidateCatalog(input.slug);
    return { ok: true, message: input.id ? "Film updated." : "Film created." };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Unauthorized" };
  }
}

export async function toggleFilmPublishAction(
  id: string,
  publish: boolean,
): Promise<ActionResult> {
  try {
    const supabase = await getAdminSupabase();
    const { error } = await supabase
      .from("films")
      .update({
        status: publish ? "published" : "draft",
        published_at: publish ? new Date().toISOString() : null,
      })
      .eq("id", id);
    if (error) return { ok: false, error: error.message };
    revalidateCatalog();
    return { ok: true, message: publish ? "Film published." : "Film unpublished." };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Unauthorized" };
  }
}

export async function deleteFilmAction(id: string): Promise<ActionResult> {
  try {
    const supabase = await getAdminSupabase();
    const { error } = await supabase.from("films").delete().eq("id", id);
    if (error) return { ok: false, error: error.message };
    revalidateCatalog();
    return { ok: true, message: "Film deleted." };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Unauthorized" };
  }
}

export async function saveGenreAction(input: {
  name: string;
  slug: string;
  description: string;
}): Promise<ActionResult> {
  try {
    const supabase = await getAdminSupabase();
    if (!input.name.trim()) return { ok: false, error: "Genre name is required." };
    if (!SLUG_RE.test(input.slug)) {
      return { ok: false, error: "Slug must use lowercase letters, numbers, and hyphens." };
    }
    const { error } = await supabase.from("genres").insert({
      name: input.name.trim(),
      slug: input.slug.trim(),
      description: input.description.trim(),
    });
    if (error) return { ok: false, error: error.message };
    revalidateCatalog();
    return { ok: true, message: "Genre created." };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Unauthorized" };
  }
}

export async function deleteGenreAction(id: string): Promise<ActionResult> {
  try {
    const supabase = await getAdminSupabase();
    const { error } = await supabase.from("genres").delete().eq("id", id);
    if (error) return { ok: false, error: error.message };
    revalidateCatalog();
    return { ok: true, message: "Genre deleted." };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Unauthorized" };
  }
}
