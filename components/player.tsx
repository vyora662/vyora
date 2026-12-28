"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { saveProgress, useStore } from "@/lib/store";
import { fetchUserProgressList, saveRemoteProgress } from "@/lib/supabase/activity";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { Content } from "@/types/content";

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
  const [subs, setSubs] = useState("");
  const [tall, setTall] = useState(false);
  const [resumePos, setResumePos] = useState<number | null>(null);

  const src = localSrc || videoUrl || "";
  const configured = isSupabaseConfigured();

  useEffect(() => () => { if (localSrc) URL.revokeObjectURL(localSrc); }, [localSrc]);
  useEffect(() => () => { if (subs) URL.revokeObjectURL(subs); }, [subs]);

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
            {subs && (
              <track
                kind="subtitles"
                src={subs}
                label="Loaded subtitles"
                default={prefs.captions}
              />
            )}
          </video>
        ) : (
          <div className="grid h-full place-items-center p-6 text-center text-muted">
            No video URL is attached to this title yet. Choose a local video file to test playback.
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-4 text-sm">
        <label>
          Video file <input type="file" accept="video/*" onChange={pick(setLocalSrc)} />
        </label>
        <label>
          Subtitles (.vtt) <input type="file" accept=".vtt" onChange={pick(setSubs)} />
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
        <label>
          Quality{" "}
          <select className="bg-surface" defaultValue={prefs.quality}>
            <option value="Auto">Auto</option>
            <option value="1080p">1080p</option>
            <option value="720p">720p</option>
          </select>
        </label>
      </div>
    </div>
  );
}
