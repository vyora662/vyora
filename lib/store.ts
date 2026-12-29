"use client";
import { useSyncExternalStore } from "react";
import type { Content, Episode, Season } from "../types/content";

export type Progress = { slug: string; ep: number; time: number; duration: number; at: number };
export type UserAccount = { name: string; email: string; role: "viewer" | "admin" };
export type SubtitleLang = "off" | "id" | "en" | "ko" | "ja" | "zh";
export type PlaybackPrefs = {
  autoplay: boolean;
  captions: boolean;
  subtitleLang: SubtitleLang;
  dataSaver: boolean;
  quality: "Auto" | "1080p" | "720p";
};

type State = {
  favorites: string[];
  history: Progress[];
  searches: string[];
  watched: string[];
  user: UserAccount | null;
  prefs: PlaybackPrefs;
  customContent: Content[];
  customSeasons: Season[];
  customEpisodes: Episode[];
};

const KEY = "vyora:v1";
const defaultPrefs: PlaybackPrefs = {
  autoplay: true,
  captions: false,
  subtitleLang: "off",
  dataSaver: false,
  quality: "Auto",
};
const empty: State = {
  favorites: [],
  history: [],
  searches: [],
  watched: [],
  user: null,
  prefs: defaultPrefs,
  customContent: [],
  customSeasons: [],
  customEpisodes: [],
};

let state = empty;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded) return;
  loaded = true;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    state = {
      favorites: Array.isArray(raw.favorites) ? raw.favorites : [],
      history: Array.isArray(raw.history) ? raw.history : [],
      searches: Array.isArray(raw.searches) ? raw.searches : [],
      watched: Array.isArray(raw.watched) ? raw.watched : [],
      user: raw.user && typeof raw.user === "object" && typeof raw.user.email === "string" ? raw.user : null,
      prefs: raw.prefs && typeof raw.prefs === "object" ? { ...defaultPrefs, ...raw.prefs } : defaultPrefs,
      customContent: Array.isArray(raw.customContent) ? raw.customContent : [],
      customSeasons: Array.isArray(raw.customSeasons) ? raw.customSeasons : [],
      customEpisodes: Array.isArray(raw.customEpisodes) ? raw.customEpisodes : [],
    };
  } catch {
    /* storage blocked or corrupt: stay in memory */
  }
}

function set(next: Partial<State>) {
  load();
  state = { ...state, ...next };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* memory only */
  }
  listeners.forEach((l) => l());
}

export const useStore = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      load();
      l();
      return () => {
        listeners.delete(l);
      };
    },
    () => state,
    () => empty,
  );

export const toggleFavorite = (slug: string) => {
  load();
  set({
    favorites: state.favorites.includes(slug)
      ? state.favorites.filter((s) => s !== slug)
      : [slug, ...state.favorites],
  });
};

export const saveProgress = (p: Progress) => {
  load();
  set({ history: [p, ...state.history.filter((h) => h.slug !== p.slug)].slice(0, 30) });
};

export const clearHistory = () => set({ history: [] });

export const addSearch = (q: string) => {
  load();
  set({ searches: [q, ...state.searches.filter((s) => s !== q)].slice(0, 6) });
};

export const clearSearches = () => set({ searches: [] });

export const toggleWatched = (id: string) => {
  load();
  set({
    watched: state.watched.includes(id)
      ? state.watched.filter((w) => w !== id)
      : [...state.watched, id],
  });
};

export const signIn = (account: UserAccount) => set({ user: account });
export const signOut = () => set({ user: null });

export const updateProfile = (patch: Partial<UserAccount>) => {
  load();
  if (!state.user) return;
  set({ user: { ...state.user, ...patch } });
};

export const updatePrefs = (patch: Partial<PlaybackPrefs>) => {
  load();
  set({ prefs: { ...state.prefs, ...patch } });
};

export const addCustomContent = (item: Content, initialSeason?: Season) => {
  load();
  set({
    customContent: [item, ...state.customContent.filter((c) => c.slug !== item.slug)],
    customSeasons: initialSeason ? [initialSeason, ...state.customSeasons] : state.customSeasons,
  });
};

export const removeCustomContent = (id: string) => {
  load();
  set({
    customContent: state.customContent.filter((c) => c.id !== id),
    customSeasons: state.customSeasons.filter((s) => s.dramaId !== id),
    customEpisodes: state.customEpisodes.filter((e) => e.dramaId !== id),
  });
};

export const addCustomEpisode = (ep: Episode) => {
  load();
  set({ customEpisodes: [ep, ...state.customEpisodes.filter((e) => e.id !== ep.id)] });
};

export const removeCustomEpisode = (id: string) => {
  load();
  set({ customEpisodes: state.customEpisodes.filter((e) => e.id !== id) });
};

export const resetAllData = () => {
  state = empty;
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* memory only */
  }
  listeners.forEach((l) => l());
};
