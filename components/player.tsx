"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { saveProgress, updatePrefs, useStore, type SubtitleLang } from "@/lib/store";
import { fetchUserProgressList, saveRemoteProgress } from "@/lib/supabase/activity";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { Content } from "@/types/content";

const SUBTITLE_LANGUAGES: { code: Exclude<SubtitleLang, "off">; label: string; sample: string }[] = [
  { code: "id", label: "Bahasa Indonesia", sample: "Setiap cerita memiliki dunianya sendiri." },
  { code: "en", label: "English", sample: "Every story has a world." },
  { code: "ko", label: "한국어 (Korean)", sample: "모든 이야기에는 각자의 세계가 있다." },
  { code: "ja", label: "日本語 (Japanese)", sample: "すべての物語には世界がある。" },
  { code: "zh", label: "中文 (Chinese)", sample: "每个故事都有属于自己的世界。" },
];

function buildVttBlobUrl(title: string, ep: number, sampleLine: string): string {
  const safeTitle = title.replaceAll("-", " ");
  const vtt = [
    "WEBVTT",
    "",
    "00:00:00.500 --> 00:00:04.500",
    `${safeTitle} — Ep ${ep}`,
    "",
    "00:00:05.000 --> 00:00:12.000",
    sampleLine,
    "",
  ].join("\n");
  return URL.createObjectURL(new Blob([vtt], { type: "text/vtt" }));
}

export function VideoPlayer({
  slug,
  ep,
  contentId,
  episodeId,
  type = "drama",
  videoUrl = null,
}: {
  slug: string;
  ep: number;
  contentId?: string;
  episodeId?: string;
  type?: Content["type"];
  videoUrl?: string | null;
}) {
  const { history, prefs } = useStore();
  const video = useRef<HTMLVideoElement>(null);
  const last = useRef(0);
  const [localSrc, setLocalSrc] = useState("");
  const [customSubs, setCustomSubs] = useState("");
  const [tall, setTall] = useState(false);
  const [resumePos, setResumePos] = useState<number | null>(null);
  const [selectedLang, setSelectedLang] = useState<SubtitleLang>(
    prefs.subtitleLang !== "off" ? prefs.subtitleLang : prefs.captions ? "id" : "off",
  );

  const src = localSrc || videoUrl || "";
  const configured = isSupabaseConfigured();

  const generatedTracks = useMemo(() => {
    if (typeof window === "undefined") return [];
    return SUBTITLE_LANGUAGES.map((lang) => ({
      ...lang,
      url: buildVttBlobUrl(slug, ep, lang.sample),
    }));
  }, [slug, ep]);

  useEffect(() => {
    return () => {
      for (const t of generatedTracks) {
        URL.revokeObjectURL(t.url);
      }
    };
  }, [generatedTracks]);

  useEffect(() => () => { if (localSrc) URL.revokeObjectURL(localSrc); }, [localSrc]);
  useEffect(() => () => { if (customSubs) URL.revokeObjectURL(customSubs); }, [customSubs]);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const tracks = v.textTracks;
    for (let i = 0; i < tracks.length; i += 1) {
      const track = tracks[i];
      if (selectedLang === "off") {
        track.mode = "disabled";
      } else if (customSubs) {
        track.mode = track.language === "custom" ? "showing" : "disabled";
      } else {
        track.mode = track.language === selectedLang ? "showing" : "disabled";
      }
    }
  }, [selectedLang, customSubs, src]);

  useEffect(() => {
    if (!configured) return;
    let active = true;
    fetchUserProgressList().then((list) => {
      if (!active) return;
      const match = list.find(
        (item) => item.slug === slug && (type === "film" || item.epNumber === ep),
      );
      if (match && !match.completed && match.positionSeconds > 0) {
        setResumePos(match.positionSeconds);
      }
    });
    return () => {
      active = false;
    };
  }, [configured, slug, ep, type]);

  const persist = useCallback(
    (force = false, completed = false) => {
      const v = video.current;
      if (!v || (!v.currentTime && !completed)) return;
      if (!force && !completed && Math.abs(v.currentTime - last.current) < 10) return;
      last.current = v.currentTime;

      const duration = Number.isFinite(v.duration) ? v.duration : 0;
      saveProgress({ slug, ep, time: v.currentTime, duration, at: Date.now() });

      if (configured && contentId) {
        void saveRemoteProgress({
          type,
          dramaId: type === "drama" ? contentId : undefined,
          episodeId: type === "drama" ? episodeId : undefined,
          filmId: type === "film" ? contentId : undefined,
          positionSeconds: v.currentTime,
          durationSeconds: duration,
          completed,
        });
      }
    },
    [configured, contentId, ep, episodeId, slug, type],
  );

  useEffect(() => {
    const onPageHide = () => persist(true, false);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      persist(true, false);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [persist]);

  const pick = (set: (u: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) set(URL.createObjectURL(f));
  };

  const handleLanguageChange = (lang: SubtitleLang) => {
    setSelectedLang(lang);
    updatePrefs({ subtitleLang: lang, captions: lang !== "off" });
  };

  return (
    <div className="space-y-3">
      <div
        className={`mx-auto overflow-hidden rounded-2xl bg-black ${
          tall ? "aspect-[9/16] max-w-xs" : "aspect-video w-full"
        }`}
      >
        {src ? (
          <video
            ref={video}
            src={src}
            controls
            playsInline
            className="h-full w-full"
            onTimeUpdate={() => persist(false, false)}
            onPause={() => persist(true, false)}
            onEnded={() => persist(true, true)}
            onLoadedMetadata={(e) => {
              const target = e.currentTarget;
              const fallbackLocal = history.find((x) => x.slug === slug && x.ep === ep)?.time;
              const pos = resumePos ?? fallbackLocal ?? 0;
              if (pos > 0 && pos < target.duration - 2) {
                target.currentTime = pos;
              }
            }}
          >
            {customSubs && (
              <track
                kind="subtitles"
                src={customSubs}
                srcLang="custom"
                label="Custom (.vtt)"
                default={selectedLang !== "off"}
              />
            )}
            {!customSubs &&
              generatedTracks.map((t) => (
                <track
                  key={t.code}
                  kind="subtitles"
                  src={t.url}
                  srcLang={t.code}
                  label={t.label}
                  default={selectedLang === t.code}
                />
              ))}
          </video>
        ) : (
          <div className="grid h-full place-items-center p-6 text-center text-muted">
            No video URL is attached to this title yet. Choose a local video file to test playback.
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <label className="flex items-center gap-2">
          Subtitle
          <select
            aria-label="Subtitle language"
            value={selectedLang}
            onChange={(e) => handleLanguageChange(e.target.value as SubtitleLang)}
            className="rounded-lg bg-surface px-2.5 py-1.5 text-sm text-white"
          >
            <option value="off">Off</option>
            {SUBTITLE_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-2">
          Quality
          <select
            aria-label="Video quality"
            className="rounded-lg bg-surface px-2.5 py-1.5 text-sm text-white"
            value={prefs.quality}
            onChange={(e) =>
              updatePrefs({ quality: e.target.value as "Auto" | "1080p" | "720p" })
            }
          >
            <option value="Auto">Auto</option>
            <option value="1080p">1080p</option>
            <option value="720p">720p</option>
          </select>
        </label>

        <button type="button" className="underline" onClick={() => setTall(!tall)}>
          {tall ? "Use 16:9" : "Use 9:16"}
        </button>

        {src && (
          <button
            type="button"
            className="underline"
            onClick={() => {
              const v = video.current;
              if (v) {
                v.currentTime = 0;
                void v.play();
              }
            }}
          >
            Replay
          </button>
        )}

        <label className="cursor-pointer text-xs text-muted underline hover:text-white">
          Video file
          <input type="file" accept="video/*" onChange={pick(setLocalSrc)} className="sr-only" />
        </label>

        <label className="cursor-pointer text-xs text-muted underline hover:text-white">
          Upload .vtt
          <input
            type="file"
            accept=".vtt"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) {
                setCustomSubs(URL.createObjectURL(f));
                if (selectedLang === "off") handleLanguageChange("id");
              }
            }}
            className="sr-only"
          />
        </label>
      </div>
    </div>
  );
}
