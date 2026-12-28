"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff, Plus, Trash2, Upload } from "lucide-react";
import {
  deleteDramaAction,
  deleteEpisodeAction,
  deleteFilmAction,
  deleteGenreAction,
  deleteSeasonAction,
  saveDramaAction,
  saveEpisodeAction,
  saveFilmAction,
  saveGenreAction,
  saveSeasonAction,
  toggleDramaPublishAction,
  toggleFilmPublishAction,
  type ActionResult,
} from "@/app/admin/actions";
import { uploadMediaAsset } from "@/lib/storage/upload";

export interface AdminDrama {
  id: string;
  title: string;
  slug: string;
  description: string;
  release_year: number;
  status: "draft" | "ongoing" | "completed" | "archived";
  featured: boolean;
  trending: boolean;
  poster_url: string | null;
}

export interface AdminSeason {
  id: string;
  drama_id: string;
  season_number: number;
  title: string;
  description: string;
}

export interface AdminEpisode {
  id: string;
  drama_id: string;
  season_id: string;
  episode_number: number;
  title: string;
  description: string;
  duration_seconds: number;
  video_provider: string;
  video_url: string | null;
  thumbnail_url: string | null;
  is_published: boolean;
}

export interface AdminFilm {
  id: string;
  title: string;
  slug: string;
  description: string;
  release_year: number;
  duration_seconds: number;
  video_provider: string;
  video_url: string | null;
  poster_url: string | null;
  status: "draft" | "published" | "archived";
  featured: boolean;
  trending: boolean;
}

export interface AdminGenre {
  id: string;
  name: string;
  slug: string;
  description: string;
}

export function AdminStudio({
  dramas,
  seasons,
  episodes,
  films,
  genres,
}: {
  dramas: AdminDrama[];
  seasons: AdminSeason[];
  episodes: AdminEpisode[];
  films: AdminFilm[];
  genres: AdminGenre[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"dramas" | "episodes" | "films" | "genres">("dramas");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<ActionResult | null>(null);

  // Drama form
  const [dTitle, setDTitle] = useState("");
  const [dSlug, setDSlug] = useState("");
  const [dDesc, setDDesc] = useState("");
  const [dYear, setDYear] = useState(2026);
  const [dStatus, setDStatus] = useState<AdminDrama["status"]>("ongoing");
  const [dFeatured, setDFeatured] = useState(false);
  const [dTrending, setDTrending] = useState(false);
  const [dPoster, setDPoster] = useState("");
  const [dGenreId, setDGenreId] = useState(genres[0]?.id ?? "");

  // Season & Episode form
  const [sDramaId, setSDramaId] = useState(dramas[0]?.id ?? "");
  const [sNumber, setSNumber] = useState(1);
  const [sTitle, setSTitle] = useState("Season 1");
  const [epSeasonId, setEpSeasonId] = useState(seasons[0]?.id ?? "");
  const [epNumber, setEpNumber] = useState(1);
  const [epTitle, setEpTitle] = useState("");
  const [epDuration, setEpDuration] = useState(240);
  const [epVideoUrl, setEpVideoUrl] = useState("");
  const [epPublished, setEpPublished] = useState(true);

  // Film form
  const [fTitle, setFTitle] = useState("");
  const [fSlug, setFSlug] = useState("");
  const [fDesc, setFDesc] = useState("");
  const [fYear, setFYear] = useState(2026);
  const [fDuration, setFDuration] = useState(540);
  const [fVideoUrl, setFVideoUrl] = useState("");
  const [fPoster, setFPoster] = useState("");
  const [fStatus, setFStatus] = useState<AdminFilm["status"]>("published");
  const [fGenreId, setFGenreId] = useState(genres[0]?.id ?? "");

  // Genre form
  const [gName, setGName] = useState("");
  const [gSlug, setGSlug] = useState("");
  const [gDesc, setGDesc] = useState("");

  const runAction = async (fn: () => Promise<ActionResult>) => {
    setBusy(true);
    setFeedback(null);
    const res = await fn();
    setBusy(false);
    setFeedback(res);
    if (res.ok) router.refresh();
    return res;
  };

  const toSlug = (val: string) =>
    val.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  const handleUpload = async (
    bucket: "posters" | "thumbnails",
    file: File,
    onDone: (url: string) => void,
  ) => {
    setBusy(true);
    try {
      const { publicUrl } = await uploadMediaAsset({ bucket, file, folder: "catalog" });
      onDone(publicUrl);
      setFeedback({ ok: true, message: "Image uploaded to storage." });
    } catch (err) {
      setFeedback({ ok: false, error: err instanceof Error ? err.message : "Upload failed." });
    } finally {
      setBusy(false);
    }
  };

  const q = search.trim().toLowerCase();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "dramas", label: `Dramas (${dramas.length})` },
              { id: "episodes", label: `Seasons & Episodes (${episodes.length})` },
              { id: "films", label: `Short Films (${films.length})` },
              { id: "genres", label: `Genres (${genres.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-full px-4 py-2 text-xs font-semibold ${
                tab === t.id ? "bg-primary text-white" : "bg-surface text-muted"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search catalog..."
          aria-label="Search admin catalog"
          className="rounded-full bg-surface px-4 py-2 text-xs text-white"
        />
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-2xl p-3 text-xs ${
            feedback.ok ? "bg-primary/20 text-white" : "bg-accent/20 text-accent"
          }`}
        >
          {feedback.ok ? feedback.message : feedback.error}
        </div>
      )}

      {tab === "dramas" && (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await runAction(() =>
                saveDramaAction({
                  title: dTitle,
                  slug: dSlug || toSlug(dTitle),
                  description: dDesc,
                  releaseYear: dYear,
                  status: dStatus,
                  featured: dFeatured,
                  trending: dTrending,
                  posterUrl: dPoster || null,
                  genreIds: dGenreId ? [dGenreId] : [],
                }),
              );
              if (res.ok) {
                setDTitle("");
                setDSlug("");
                setDDesc("");
                setDPoster("");
              }
            }}
            className="space-y-3 rounded-3xl bg-surface p-6"
          >
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <Plus size={16} className="text-accent" />
              Create Drama
            </h2>
            <input
              required
              value={dTitle}
              onChange={(e) => setDTitle(e.target.value)}
              placeholder="Drama title"
              className="w-full rounded-xl bg-bg p-3 text-sm"
            />
            <input
              value={dSlug}
              onChange={(e) => setDSlug(e.target.value)}
              placeholder="Slug (auto if blank)"
              className="w-full rounded-xl bg-bg p-3 text-sm"
            />
            <textarea
              rows={3}
              value={dDesc}
              onChange={(e) => setDDesc(e.target.value)}
              placeholder="Premise"
              className="w-full rounded-xl bg-bg p-3 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                value={dYear}
                onChange={(e) => setDYear(Number(e.target.value))}
                className="rounded-xl bg-bg p-3 text-sm"
              />
              <select
                value={dStatus}
                onChange={(e) => setDStatus(e.target.value as AdminDrama["status"])}
                className="rounded-xl bg-bg p-3 text-sm"
              >
                <option value="ongoing">Ongoing (Published)</option>
                <option value="completed">Completed (Published)</option>
                <option value="draft">Draft</option>
              </select>
            </div>
            {genres.length > 0 && (
              <select
                value={dGenreId}
                onChange={(e) => setDGenreId(e.target.value)}
                className="w-full rounded-xl bg-bg p-3 text-sm"
              >
                {genres.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            )}
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-xs text-muted hover:text-white">
              <Upload size={14} />
              Upload Poster
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleUpload("posters", file, setDPoster);
                }}
                className="sr-only"
              />
            </label>
            {dPoster && <p className="truncate text-xs text-primary">{dPoster}</p>}
            <div className="flex gap-4 text-xs text-muted">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={dFeatured}
                  onChange={(e) => setDFeatured(e.target.checked)}
                />
                Featured
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={dTrending}
                  onChange={(e) => setDTrending(e.target.checked)}
                />
                Trending
              </label>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-full bg-primary py-3 text-sm font-semibold text-white hover:bg-accent disabled:opacity-60"
            >
              {busy ? "Saving..." : "Save Drama"}
            </button>
          </form>

          <div className="space-y-2">
            {dramas
              .filter((d) => !q || `${d.title} ${d.slug}`.toLowerCase().includes(q))
              .map((d) => {
                const isPublished = d.status === "ongoing" || d.status === "completed";
                return (
                  <div
                    key={d.id}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-surface p-4"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{d.title}</p>
                      <p className="text-xs text-muted">
                        /{d.slug} · {d.status} · {d.release_year}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => runAction(() => toggleDramaPublishAction(d.id, !isPublished))}
                        className="rounded-full border border-white/15 p-2 text-xs text-muted hover:text-white"
                        title={isPublished ? "Unpublish" : "Publish"}
                      >
                        {isPublished ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Delete "${d.title}" and all its episodes?`)) {
                            void runAction(() => deleteDramaAction(d.id));
                          }
                        }}
                        className="rounded-full p-2 text-muted hover:text-accent"
                        title="Delete drama"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {tab === "episodes" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await runAction(() =>
                  saveSeasonAction({
                    dramaId: sDramaId,
                    seasonNumber: sNumber,
                    title: sTitle,
                    description: "",
                  }),
                );
              }}
              className="space-y-3 rounded-3xl bg-surface p-6"
            >
              <h2 className="text-lg font-semibold">Create Season</h2>
              <select
                value={sDramaId}
                onChange={(e) => setSDramaId(e.target.value)}
                className="w-full rounded-xl bg-bg p-3 text-sm"
              >
                {dramas.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  min={1}
                  value={sNumber}
                  onChange={(e) => setSNumber(Number(e.target.value))}
                  className="rounded-xl bg-bg p-3 text-sm"
                />
                <input
                  value={sTitle}
                  onChange={(e) => setSTitle(e.target.value)}
                  placeholder="Season title"
                  className="rounded-xl bg-bg p-3 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="rounded-full bg-primary px-5 py-2.5 text-xs font-semibold text-white"
              >
                Add Season
              </button>
            </form>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const season = seasons.find((s) => s.id === epSeasonId);
                const res = await runAction(() =>
                  saveEpisodeAction({
                    dramaId: season?.drama_id ?? sDramaId,
                    seasonId: epSeasonId,
                    episodeNumber: epNumber,
                    title: epTitle,
                    description: "",
                    durationSeconds: epDuration,
                    videoProvider: "external",
                    videoUrl: epVideoUrl || null,
                    isPublished: epPublished,
                  }),
                );
                if (res.ok) {
                  setEpTitle("");
                  setEpNumber((n) => n + 1);
                }
              }}
              className="space-y-3 rounded-3xl bg-surface p-6"
            >
              <h2 className="text-lg font-semibold">Create Episode</h2>
              <select
                value={epSeasonId}
                onChange={(e) => setEpSeasonId(e.target.value)}
                className="w-full rounded-xl bg-bg p-3 text-sm"
              >
                {seasons.map((s) => {
                  const d = dramas.find((dr) => dr.id === s.drama_id);
                  return (
                    <option key={s.id} value={s.id}>
                      {d?.title ?? "Drama"} — {s.title}
                    </option>
                  );
                })}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  min={1}
                  value={epNumber}
                  onChange={(e) => setEpNumber(Number(e.target.value))}
                  placeholder="Episode #"
                  className="rounded-xl bg-bg p-3 text-sm"
                />
                <input
                  type="number"
                  min={1}
                  value={epDuration}
                  onChange={(e) => setEpDuration(Number(e.target.value))}
                  placeholder="Seconds"
                  className="rounded-xl bg-bg p-3 text-sm"
                />
              </div>
              <input
                required
                value={epTitle}
                onChange={(e) => setEpTitle(e.target.value)}
                placeholder="Episode title"
                className="w-full rounded-xl bg-bg p-3 text-sm"
              />
              <input
                value={epVideoUrl}
                onChange={(e) => setEpVideoUrl(e.target.value)}
                placeholder="Video playback URL (CDN / provider)"
                className="w-full rounded-xl bg-bg p-3 text-sm"
              />
              <label className="flex items-center gap-2 text-xs text-muted">
                <input
                  type="checkbox"
                  checked={epPublished}
                  onChange={(e) => setEpPublished(e.target.checked)}
                />
                Published
              </label>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-full bg-primary py-3 text-sm font-semibold text-white"
              >
                Save Episode
              </button>
            </form>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-muted">Seasons ({seasons.length})</h3>
            {seasons.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-xl bg-surface px-4 py-3 text-xs"
              >
                <span>
                  {dramas.find((d) => d.id === s.drama_id)?.title} · {s.title}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Delete ${s.title}?`)) {
                      void runAction(() => deleteSeasonAction(s.id));
                    }
                  }}
                  className="text-muted hover:text-accent"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}

            <h3 className="pt-3 text-sm font-semibold text-muted">
              Episodes ({episodes.length})
            </h3>
            {episodes
              .filter((e) => !q || e.title.toLowerCase().includes(q))
              .map((ep) => (
                <div
                  key={ep.id}
                  className="flex items-center justify-between rounded-xl bg-surface px-4 py-3 text-xs"
                >
                  <span>
                    Ep {ep.episode_number}: {ep.title} ({Math.round(ep.duration_seconds / 60)}m) ·{" "}
                    {ep.is_published ? "Published" : "Draft"}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Delete "${ep.title}"?`)) {
                        void runAction(() => deleteEpisodeAction(ep.id));
                      }
                    }}
                    className="text-muted hover:text-accent"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
          </div>
        </div>
      )}

      {tab === "films" && (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await runAction(() =>
                saveFilmAction({
                  title: fTitle,
                  slug: fSlug || toSlug(fTitle),
                  description: fDesc,
                  releaseYear: fYear,
                  durationSeconds: fDuration,
                  videoProvider: "external",
                  videoUrl: fVideoUrl || null,
                  posterUrl: fPoster || null,
                  status: fStatus,
                  featured: false,
                  trending: false,
                  genreIds: fGenreId ? [fGenreId] : [],
                }),
              );
              if (res.ok) {
                setFTitle("");
                setFSlug("");
                setFDesc("");
                setFVideoUrl("");
                setFPoster("");
              }
            }}
            className="space-y-3 rounded-3xl bg-surface p-6"
          >
            <h2 className="text-lg font-semibold">Create Short Film</h2>
            <input
              required
              value={fTitle}
              onChange={(e) => setFTitle(e.target.value)}
              placeholder="Film title"
              className="w-full rounded-xl bg-bg p-3 text-sm"
            />
            <input
              value={fSlug}
              onChange={(e) => setFSlug(e.target.value)}
              placeholder="Slug (auto if blank)"
              className="w-full rounded-xl bg-bg p-3 text-sm"
            />
            <textarea
              rows={3}
              value={fDesc}
              onChange={(e) => setFDesc(e.target.value)}
              placeholder="Premise"
              className="w-full rounded-xl bg-bg p-3 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                value={fYear}
                onChange={(e) => setFYear(Number(e.target.value))}
                className="rounded-xl bg-bg p-3 text-sm"
              />
              <input
                type="number"
                min={1}
                value={fDuration}
                onChange={(e) => setFDuration(Number(e.target.value))}
                placeholder="Duration (sec)"
                className="rounded-xl bg-bg p-3 text-sm"
              />
            </div>
            <input
              value={fVideoUrl}
              onChange={(e) => setFVideoUrl(e.target.value)}
              placeholder="Video playback URL"
              className="w-full rounded-xl bg-bg p-3 text-sm"
            />
            <select
              value={fStatus}
              onChange={(e) => setFStatus(e.target.value as AdminFilm["status"])}
              className="w-full rounded-xl bg-bg p-3 text-sm"
            >
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
            {genres.length > 0 && (
              <select
                value={fGenreId}
                onChange={(e) => setFGenreId(e.target.value)}
                className="w-full rounded-xl bg-bg p-3 text-sm"
              >
                {genres.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            )}
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-xs text-muted hover:text-white">
              <Upload size={14} />
              Upload Poster
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleUpload("posters", file, setFPoster);
                }}
                className="sr-only"
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-full bg-primary py-3 text-sm font-semibold text-white"
            >
              Save Film
            </button>
          </form>

          <div className="space-y-2">
            {films
              .filter((f) => !q || `${f.title} ${f.slug}`.toLowerCase().includes(q))
              .map((f) => {
                const isPublished = f.status === "published";
                return (
                  <div
                    key={f.id}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-surface p-4"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{f.title}</p>
                      <p className="text-xs text-muted">
                        /{f.slug} · {f.status} · {Math.round(f.duration_seconds / 60)}m
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => runAction(() => toggleFilmPublishAction(f.id, !isPublished))}
                        className="rounded-full border border-white/15 p-2 text-xs text-muted hover:text-white"
                        title={isPublished ? "Unpublish" : "Publish"}
                      >
                        {isPublished ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Delete "${f.title}"?`)) {
                            void runAction(() => deleteFilmAction(f.id));
                          }
                        }}
                        className="rounded-full p-2 text-muted hover:text-accent"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {tab === "genres" && (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await runAction(() =>
                saveGenreAction({
                  name: gName,
                  slug: gSlug || toSlug(gName),
                  description: gDesc,
                }),
              );
              if (res.ok) {
                setGName("");
                setGSlug("");
                setGDesc("");
              }
            }}
            className="space-y-3 rounded-3xl bg-surface p-6"
          >
            <h2 className="text-lg font-semibold">Create Genre</h2>
            <input
              required
              value={gName}
              onChange={(e) => setGName(e.target.value)}
              placeholder="Genre name"
              className="w-full rounded-xl bg-bg p-3 text-sm"
            />
            <input
              value={gSlug}
              onChange={(e) => setGSlug(e.target.value)}
              placeholder="Slug (auto if blank)"
              className="w-full rounded-xl bg-bg p-3 text-sm"
            />
            <textarea
              rows={2}
              value={gDesc}
              onChange={(e) => setGDesc(e.target.value)}
              placeholder="Description"
              className="w-full rounded-xl bg-bg p-3 text-sm"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-full bg-primary py-3 text-sm font-semibold text-white"
            >
              Save Genre
            </button>
          </form>

          <div className="space-y-2">
            {genres.map((g) => (
              <div
                key={g.id}
                className="flex items-center justify-between rounded-2xl bg-surface p-4"
              >
                <div>
                  <p className="font-medium">{g.name}</p>
                  <p className="text-xs text-muted">/{g.slug}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Delete genre "${g.name}"?`)) {
                      void runAction(() => deleteGenreAction(g.id));
                    }
                  }}
                  className="text-muted hover:text-accent"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
