"use client";
import Link from "next/link";
import { Heart } from "lucide-react";
import { useEffect, useState } from "react";
import { meta, type Item } from "@/lib/data";
import { toggleFavorite, useStore } from "@/lib/store";
import {
  fetchUserFavoriteSlugs,
  fetchUserProgressList,
  toggleUserFavorite,
  type RemoteProgressItem,
} from "@/lib/supabase/activity";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { Content } from "@/types/content";

// generated artwork fallback when no remote poster URL is attached
export function Poster({
  item,
  className = "",
}: {
  item: Item & { poster?: string | null };
  className?: string;
}) {
  const h = item.hue;
  return (
    <div
      role="img"
      aria-label={`${item.title} poster`}
      className={`relative flex aspect-[2/3] items-end overflow-hidden rounded-2xl p-3 ${className}`}
      style={{
        background: `radial-gradient(circle at 70% 25%, hsl(${h} 85% 68%) 0 14%, transparent 15%), linear-gradient(165deg, hsl(${h} 60% 32%), hsl(${(h + 60) % 360} 55% 9%))`,
      }}
    >
      {item.poster && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.poster}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
      <span className="relative z-10 text-lg font-semibold leading-tight">{item.title}</span>
    </div>
  );
}

export function ContentCard({ item }: { item: Item & { poster?: string | null } }) {
  return (
    <Link href={`/${item.type}/${item.slug}`} className="group block min-w-0">
      <Poster
        item={item}
        className="transition-transform group-hover:-translate-y-1 group-active:scale-95"
      />
      <p className="mt-2 truncate text-sm">{item.title}</p>
      <p className="truncate text-xs text-muted">
        {item.genre}, {meta(item)}
      </p>
    </Link>
  );
}

export const Grid = ({ list }: { list: (Item & { poster?: string | null })[] }) =>
  list.length ? (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
      {list.map((i) => (
        <ContentCard key={i.id} item={i} />
      ))}
    </div>
  ) : (
    <p className="rounded-2xl bg-surface p-6 text-muted">
      Nothing here yet. Try another filter or explore the catalog.
    </p>
  );

export const Row = ({
  title,
  list,
}: {
  title: string;
  list: (Item & { poster?: string | null })[];
}) => (
  <section className="space-y-3">
    <h2 className="text-xl font-semibold">{title}</h2>
    <div className="flex snap-x gap-4 overflow-x-auto pb-2">
      {list.map((i) => (
        <div key={i.id} className="w-36 shrink-0 snap-start md:w-44">
          <ContentCard item={i} />
        </div>
      ))}
    </div>
  </section>
);

export function FavoriteButton({
  slug,
  contentId,
  type,
}: {
  slug: string;
  contentId?: string;
  type?: Content["type"];
}) {
  const localOn = useStore().favorites.includes(slug);
  const configured = isSupabaseConfigured();
  const [remoteOn, setRemoteOn] = useState<boolean | null>(null);
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [promptLogin, setPromptLogin] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!configured) return;
    let active = true;
    fetchUserFavoriteSlugs().then((res) => {
      if (!active) return;
      setAuthenticated(res.authenticated);
      setRemoteOn(res.slugs.includes(slug));
    });
    return () => {
      active = false;
    };
  }, [configured, slug]);

  const isOn = configured && authenticated ? Boolean(remoteOn) : localOn;

  const handleClick = async () => {
    if (!configured) {
      toggleFavorite(slug);
      return;
    }
    if (!contentId || !type) return;
    setBusy(true);
    const res = await toggleUserFavorite({ contentId, type });
    setBusy(false);
    if (res.requiresAuth) {
      setPromptLogin(true);
      return;
    }
    if (res.ok) {
      setAuthenticated(true);
      setRemoteOn(res.saved);
      setPromptLogin(false);
    }
  };

  return (
    <div className="inline-flex flex-col items-start gap-1.5">
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        aria-pressed={isOn}
        className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-3 disabled:opacity-60"
      >
        <Heart size={18} className={isOn ? "fill-accent text-accent" : ""} />
        {isOn ? "In Library" : "Add to Library"}
      </button>
      {promptLogin && (
        <span className="text-xs text-muted">
          <Link href="/login" className="text-accent underline">
            Sign in
          </Link>{" "}
          to save favorites to your account.
        </span>
      )}
    </div>
  );
}

export function Continue() {
  const { history } = useStore();
  const configured = isSupabaseConfigured();
  const [remote, setRemote] = useState<RemoteProgressItem[] | null>(null);

  useEffect(() => {
    if (!configured) return;
    let active = true;
    fetchUserProgressList().then((list) => {
      if (active && list.length > 0) setRemote(list);
    });
    return () => {
      active = false;
    };
  }, [configured]);

  const itemsToShow =
    remote && remote.length > 0
      ? remote.map((r) => ({
          key: r.id,
          href: `/watch/${r.slug}${r.type === "drama" ? `?ep=${r.epNumber}` : ""}`,
          title: r.title,
          subtitle: r.completed
            ? "Completed"
            : r.type === "drama"
              ? `Resume episode ${r.epNumber}`
              : "Resume film",
          time: r.positionSeconds,
          duration: r.durationSeconds || 1,
        }))
      : history.map((h) => ({
          key: h.slug,
          href: `/watch/${h.slug}?ep=${h.ep}`,
          title: h.slug.replaceAll("-", " "),
          subtitle: `Resume episode ${h.ep}`,
          time: h.time,
          duration: h.duration || 1,
        }));

  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold">Continue watching</h2>
      {!itemsToShow.length && <p className="text-muted">Videos you play appear here.</p>}
      <div className="flex gap-4 overflow-x-auto pb-2">
        {itemsToShow.map((h) => (
          <Link key={h.key} href={h.href} className="w-56 shrink-0 rounded-2xl bg-surface p-4">
            <p className="truncate capitalize">{h.title}</p>
            <p className="text-xs text-muted">{h.subtitle}</p>
            <progress className="mt-2 h-1 w-full accent-accent" value={h.time} max={h.duration} />
          </Link>
        ))}
      </div>
    </section>
  );
}
