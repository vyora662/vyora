"use client";

import { createClient } from "@/lib/supabase/client";

export type MediaBucket = "posters" | "backdrops" | "thumbnails" | "avatars";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function uploadMediaAsset({
  bucket,
  file,
  folder,
}: {
  bucket: MediaBucket;
  file: File;
  folder: string;
}): Promise<{ publicUrl: string; path: string }> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error("Only JPEG, PNG, and WebP images are allowed.");
  }

  const maxBytes = bucket === "avatars" ? 2 * 1024 * 1024 : 5 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error(
      `File is too large. Maximum size for ${bucket} is ${bucket === "avatars" ? "2MB" : "5MB"}.`,
    );
  }

  const supabase = createClient();
  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "webp";
  const uniqueId =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : String(Date.now());
  const filePath = `${folder}/${Date.now()}-${uniqueId}.${ext}`;

  const { error } = await supabase.storage.from(bucket).upload(filePath, file, {
    cacheControl: "3600",
    upsert: false,
    contentType: file.type,
  });

  if (error) {
    throw new Error(error.message);
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
  return { publicUrl: data.publicUrl, path: filePath };
}
