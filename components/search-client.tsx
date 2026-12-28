"use client";

import { useMemo, useState } from "react";
import { Grid } from "@/components/content";
import { addSearch, clearSearches, useStore } from "@/lib/store";
import type { Content } from "@/types/content";

export function SearchClient({ catalog }: { catalog: Content[] }) {
  const [q, setQ] = useState("");
  const { searches } = useStore();

  const chips = (list: string[]) => (
    <div className="flex flex-wrap gap-2">
      {list.map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => setQ(s)}
          className="rounded-full bg-surface px-4 py-2 text-sm"
        >
          {s}
        </button>
      ))}
    </div>
  );

  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return [];
    return catalog.filter((c) => `${c.title} ${c.genres.join(" ")}`.toLowerCase().includes(t));
  }, [catalog, q]);

  const popular = useMemo(
    () => [...catalog].sort((a, b) => b.rating - a.rating).slice(0, 6),
    [catalog],
  );

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim()) addSearch(q.trim());
        }}
      >
        <input
          type="search"
          aria-label="Search by title or genre"
          placeholder="Title or genre, then Enter"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="w-full rounded-2xl bg-surface p-5 text-lg"
        />
      </form>

      {q && (
        <button type="button" onClick={() => setQ("")} className="text-sm underline">
          Clear search
        </button>
      )}

      {q.trim() ? (
        results.length ? (
          (["drama", "film"] as const).map((t) => {
            const group = results.filter((r) => r.type === t);
            return group.length ? (
              <section key={t} className="space-y-3">
                <h2 className="font-semibold">
                  {t === "drama" ? "Dramas" : "Short films"} ({group.length})
                </h2>
                <Grid list={group} />
              </section>
            ) : null;
          })
        ) : (
          <p className="text-muted">No results for “{q}”. Try a genre such as Romance.</p>
        )
      ) : (
        <>
          <h2 className="font-semibold">Trending searches</h2>
          {chips(["Romance", "Mystery", "Blue Hour"])}
          <h2 className="font-semibold">Your history</h2>
          {searches.length ? (
            <>
              {chips(searches)}
              <button type="button" onClick={clearSearches} className="text-sm underline">
                Clear history
              </button>
            </>
          ) : (
            <p className="text-muted">Press Enter after typing to save a search.</p>
          )}
          <h2 className="font-semibold">Popular</h2>
          <Grid list={popular} />
        </>
      )}
    </div>
  );
}
