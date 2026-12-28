"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Continue, Grid } from "@/components/content";
import { useStore } from "@/lib/store";
import {
  fetchUserFavoriteSlugs,
  fetchUserProgressList,
  type RemoteProgressItem,
} from "@/lib/supabase/activity";
import type { Content } from "@/types/content";

export function LibraryClient({
  catalog,
  isAuthenticated,
  supabaseConfigured,
}: {
  catalog: Content[];
  isAuthenticated: boolean;
  supabaseConfigured: boolean;
}) {
  const { favorites, history } = useStore();
  const [remoteSlugs, setRemoteSlugs] = useState<string[] | null>(null);
  const [remoteProgress, setRemoteProgress] = useState<RemoteProgressItem[] | null>(null);

  useEffect(() => {
    if (!supabaseConfigured || !isAuthenticated) return;
    let active = true;
    Promise.all([fetchUserFavoriteSlugs(), fetchUserProgressList()]).then(([favRes, progRes]) => {
      if (!active) return;
      setRemoteSlugs(favRes.slugs);
      setRemoteProgress(progRes);
    });
    return () => {
      active = false;
    };
  }, [supabaseConfigured, isAuthenticated]);

  if (supabaseConfigured && !isAuthenticated) {
    return (
      <div className="space-y-4 rounded-3xl bg-surface p-8 text-center">
        <p className="text-base font-medium">Sign in to view your synced Library</p>
        <p className="text-sm text-muted">
          Your saved dramas, short films, and watch history sync across devices when signed in.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link
            href="/login?next=/library"
            className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-accent"
          >
            Sign In
          </Link>
          <Link
            href="/register"
            className="rounded-full border border-white/20 px-6 py-3 text-sm hover:border-white/40"
          >
            Register
          </Link>
        </div>
      </div>
    );
  }

  const activeFavs = isAuthenticated && remoteSlugs ? remoteSlugs : favorites;
  const saved = (t: Content["type"]) =>
    catalog.filter((i) => i.type === t && activeFavs.includes(i.slug));

  const historyItems =
    isAuthenticated && remoteProgress
      ? catalog.filter((i) => remoteProgress.some((p) => p.slug === i.slug))
      : catalog.filter((i) => history.some((h) => h.slug === i.slug));

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted">
        {isAuthenticated
          ? "Synced with your VYORA account."
          : "Saved on this device only (demo mode)."}
      </p>
      <Continue />
      <h2 className="text-xl font-semibold">Saved dramas</h2>
      <Grid list={saved("drama")} />
      <h2 className="text-xl font-semibold">Saved films</h2>
      <Grid list={saved("film")} />
      <h2 className="text-xl font-semibold">Watch history</h2>
      <Grid list={historyItems} />
    </div>
  );
}
