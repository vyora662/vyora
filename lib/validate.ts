import type { Content, Episode, Season } from "../types/content";

export function validateContent(c: Content, all: Content[], seasons: Season[]) {
  const errors: string[] = [];
  if (!c.title.trim()) errors.push("Title is required.");
  if (!c.description.trim()) errors.push("Description is required.");
  if (!c.genres.length) errors.push("Choose at least one genre.");
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(c.slug)) errors.push("Slug may use lowercase letters, numbers and single hyphens.");
  if (all.some((o) => o.id !== c.id && o.slug === c.slug)) errors.push("Slug is already used.");
  const own = seasons.some((s) => s.dramaId === c.id);
  if (c.type === "drama" && !own) errors.push("A published drama needs at least one season.");
  if (c.type === "film" && !(c.duration > 0)) errors.push("Duration must be positive.");
  if (c.type === "film" && own) errors.push("A short film cannot have seasons.");
  return errors;
}
export function validateEpisode(e: Episode, seasons: Season[]) {
  const errors: string[] = [];
  if (!seasons.some((s) => s.id === e.seasonId && s.dramaId === e.dramaId)) errors.push("Episode must belong to an existing drama and season.");
  if (!Number.isInteger(e.episodeNumber) || e.episodeNumber < 1) errors.push("Episode number must be a positive whole number.");
  if (!(e.duration > 0)) errors.push("Duration must be positive.");
  if (e.isPublished && !e.videoUrl) errors.push("A published episode needs a video source.");
  return errors;
}
