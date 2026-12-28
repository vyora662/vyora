"use client";

import { createClient } from "./client";
import type { Content } from "@/types/content";

export interface RemoteProgressItem {
  id: string;
  slug: string;
  title: string;
  type: Content["type"];
  epNumber: number;
  positionSeconds: number;
  durationSeconds: number;
  completed: boolean;
  updatedAt: string;
}

export async function fetchUserFavoriteSlugs(): Promise<{
  authenticated: boolean;
  slugs: string[];
}> {
  const supabase = createClient();
  if (!supabase) return { authenticated: false, slugs: [] };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { authenticated: false, slugs: [] };

  const { data } = await supabase
    .from("favorites")
    .select("dramas(slug), films(slug)")
    .eq("user_id", user.id);

  const slugs: string[] = [];
  if (Array.isArray(data)) {
    for (const row of data as unknown as {
      dramas: { slug: string } | null;
      films: { slug: string } | null;
    }[]) {
      if (row.dramas?.slug) slugs.push(row.dramas.slug);
      if (row.films?.slug) slugs.push(row.films.slug);
    }
  }
  return { authenticated: true, slugs };
}

export async function toggleUserFavorite({
  contentId,
  type,
}: {
  contentId: string;
  type: Content["type"];
}): Promise<{ ok: boolean; saved: boolean; requiresAuth?: boolean; error?: string }> {
  const supabase = createClient();
  if (!supabase) return { ok: false, saved: false, error: "Supabase not configured" };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, saved: false, requiresAuth: true };

  const column = type === "drama" ? "drama_id" : "film_id";
  const { data: existing } = await supabase
    .from("favorites")
    .select("id")
    .eq("user_id", user.id)
    .eq(column, contentId)
    .maybeSingle();

  if (existing?.id) {
    const { error } = await supabase.from("favorites").delete().eq("id", existing.id);
    if (error) return { ok: false, saved: true, error: error.message };
    return { ok: true, saved: false };
  }

  const payload: { user_id: string; drama_id: string | null; film_id: string | null } =
    type === "drama"
      ? { user_id: user.id, drama_id: contentId, film_id: null }
      : { user_id: user.id, drama_id: null, film_id: contentId };

  const { error } = await supabase.from("favorites").insert(payload);
  if (error) return { ok: false, saved: false, error: error.message };
  return { ok: true, saved: true };
}

export async function saveRemoteProgress({
  type,
  dramaId,
  episodeId,
  filmId,
  positionSeconds,
  durationSeconds,
  completed,
}: {
  type: Content["type"];
  dramaId?: string;
  episodeId?: string;
  filmId?: string;
  positionSeconds: number;
  durationSeconds: number;
  completed: boolean;
}) {
  const supabase = createClient();
  if (!supabase) return;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const pos = Math.max(0, Math.floor(positionSeconds));
  const dur = Math.max(0, Math.floor(durationSeconds));

  if (type === "drama" && episodeId) {
    await supabase.from("watch_progress").upsert(
      {
        user_id: user.id,
        episode_id: episodeId,
        film_id: null,
        position_seconds: pos,
        duration_seconds: dur,
        completed,
      },
      { onConflict: "user_id,episode_id" },
    );

    if (dramaId && pos > 0) {
      await supabase.from("watch_history").insert({
        user_id: user.id,
        drama_id: dramaId,
        episode_id: episodeId,
        film_id: null,
      });
    }
  } else if (type === "film" && filmId) {
    await supabase.from("watch_progress").upsert(
      {
        user_id: user.id,
        episode_id: null,
        film_id: filmId,
        position_seconds: pos,
        duration_seconds: dur,
        completed,
      },
      { onConflict: "user_id,film_id" },
    );

    if (pos > 0) {
      await supabase.from("watch_history").insert({
        user_id: user.id,
        drama_id: null,
        episode_id: null,
        film_id: filmId,
      });
    }
  }
}

export async function fetchUserProgressList(): Promise<RemoteProgressItem[]> {
  const supabase = createClient();
  if (!supabase) return [];

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data } = await supabase
    .from("watch_progress")
    .select(
      "id, position_seconds, duration_seconds, completed, updated_at, episodes(episode_number, dramas(slug, title)), films(slug, title)",
    )
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false })
    .limit(20);

  if (!Array.isArray(data)) return [];

  const list: RemoteProgressItem[] = [];
  for (const row of data as unknown as {
    id: string;
    position_seconds: number;
    duration_seconds: number;
    completed: boolean;
    updated_at: string;
    episodes: {
      episode_number: number;
      dramas: { slug: string; title: string } | null;
    } | null;
    films: { slug: string; title: string } | null;
  }[]) {
    if (row.episodes?.dramas) {
      list.push({
        id: row.id,
        slug: row.episodes.dramas.slug,
        title: row.episodes.dramas.title,
        type: "drama",
        epNumber: row.episodes.episode_number,
        positionSeconds: row.position_seconds,
        durationSeconds: row.duration_seconds,
        completed: row.completed,
        updatedAt: row.updated_at,
      });
    } else if (row.films) {
      list.push({
        id: row.id,
        slug: row.films.slug,
        title: row.films.title,
        type: "film",
        epNumber: 1,
        positionSeconds: row.position_seconds,
        durationSeconds: row.duration_seconds,
        completed: row.completed,
        updatedAt: row.updated_at,
      });
    }
  }
  return list;
}
