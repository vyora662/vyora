"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut, ShieldCheck, Upload, User } from "lucide-react";
import type { AuthContextUser } from "@/lib/auth/server";
import { uploadMediaAsset } from "@/lib/storage/upload";
import { createClient } from "@/lib/supabase/client";
import { updatePrefs, useStore } from "@/lib/store";

export function ProfileClient({
  user,
  supabaseConfigured,
}: {
  user: AuthContextUser | null;
  supabaseConfigured: boolean;
}) {
  const router = useRouter();
  const { prefs, favorites, history, watched } = useStore();

  const [displayName, setDisplayName] = useState(user?.displayName ?? "");
  const [username, setUsername] = useState(user?.username ?? "");
  const [bio, setBio] = useState(user?.bio ?? "");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl ?? "");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");
    setError("");
    const supabase = createClient();
    if (!supabase || !user) return;

    setSaving(true);
    const { error: updateErr } = await supabase
      .from("profiles")
      .update({
        display_name: displayName.trim(),
        username: username.trim() || null,
        bio: bio.trim(),
        avatar_url: avatarUrl || null,
      })
      .eq("id", user.id);
    setSaving(false);

    if (updateErr) {
      setError(updateErr.message);
      return;
    }

    setMessage("Profile saved.");
    router.refresh();
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setError("");
    setMessage("");
    setUploading(true);
    try {
      const { publicUrl } = await uploadMediaAsset({
        bucket: "avatars",
        file,
        folder: user.id,
      });
      setAvatarUrl(publicUrl);
      const supabase = createClient();
      if (supabase) {
        await supabase.from("profiles").update({ avatar_url: publicUrl }).eq("id", user.id);
      }
      setMessage("Avatar uploaded.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Avatar upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleSignOut = async () => {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-6 rounded-3xl bg-surface p-6 md:flex-row md:items-center">
        <div className="flex items-center gap-4">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt={displayName || "Profile avatar"}
              className="h-16 w-16 rounded-full object-cover"
            />
          ) : (
            <div className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-accent text-xl font-semibold">
              {user ? user.displayName.slice(0, 2).toUpperCase() : <User size={26} />}
            </div>
          )}

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-semibold">
                {user ? user.displayName : "Guest Viewer"}
              </h2>
              {user?.isAdmin && (
                <span className="rounded-full bg-primary/25 px-2.5 py-0.5 text-xs font-medium text-accent">
                  Admin
                </span>
              )}
            </div>
            <p className="text-sm text-muted">
              {user
                ? user.email
                : supabaseConfigured
                  ? "Sign in to sync your favorites and watch progress across devices."
                  : "Supabase is not configured yet. Running with local demo state."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {user ? (
            <>
              {user.isAdmin && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white"
                >
                  <ShieldCheck size={16} />
                  Admin Studio
                </Link>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-2.5 text-sm hover:border-white/40"
              >
                <LogOut size={16} />
                Sign Out
              </button>
            </>
          ) : (
            <div className="flex gap-3">
              <Link
                href="/login"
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
          )}
        </div>
      </section>

      {!user && (
        <section className="grid grid-cols-3 gap-4">
          <div className="rounded-2xl bg-surface p-4">
            <p className="text-2xl font-semibold">{favorites.length}</p>
            <p className="text-xs text-muted">Local Saved</p>
          </div>
          <div className="rounded-2xl bg-surface p-4">
            <p className="text-2xl font-semibold">{history.length}</p>
            <p className="text-xs text-muted">Local History</p>
          </div>
          <div className="rounded-2xl bg-surface p-4">
            <p className="text-2xl font-semibold">{watched.length}</p>
            <p className="text-xs text-muted">Watched</p>
          </div>
        </section>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <section className="space-y-4 rounded-2xl bg-surface p-6">
          <h3 className="text-lg font-semibold">Profile Details</h3>
          {user ? (
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <label className="block space-y-1 text-xs text-muted">
                Display Name
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-xl bg-bg p-3 text-sm text-white"
                />
              </label>

              <label className="block space-y-1 text-xs text-muted">
                Username
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="optional handle"
                  className="w-full rounded-xl bg-bg p-3 text-sm text-white"
                />
              </label>

              <label className="block space-y-1 text-xs text-muted">
                Bio
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell others what worlds you love..."
                  className="w-full rounded-xl bg-bg p-3 text-sm text-white"
                />
              </label>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-xs text-muted hover:text-white">
                <Upload size={14} />
                {uploading ? "Uploading avatar..." : "Upload Avatar (max 2MB)"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleAvatarUpload}
                  disabled={uploading}
                  className="sr-only"
                />
              </label>

              {error && <p className="text-xs text-accent">{error}</p>}
              {message && <p className="text-xs text-primary">{message}</p>}

              <button
                type="submit"
                disabled={saving}
                className="block rounded-full bg-primary px-6 py-2.5 text-xs font-semibold text-white hover:bg-accent disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Profile"}
              </button>
            </form>
          ) : (
            <p className="text-sm text-muted">
              Sign in to edit your display name, username, bio, and avatar.
            </p>
          )}
        </section>

        <section className="space-y-4 rounded-2xl bg-surface p-6">
          <h3 className="text-lg font-semibold">Playback Preferences</h3>

          <label className="flex items-center justify-between gap-4 text-sm">
            <span>
              <strong className="block font-medium">Autoplay next episode</strong>
              <span className="text-xs text-muted">Automatically advance to the next episode.</span>
            </span>
            <input
              type="checkbox"
              checked={prefs.autoplay}
              onChange={(e) => updatePrefs({ autoplay: e.target.checked })}
              className="h-4 w-4 accent-accent"
            />
          </label>

          <label className="flex items-center justify-between gap-4 text-sm">
            <span>
              <strong className="block font-medium">Subtitles by default</strong>
              <span className="text-xs text-muted">Enable captions when available.</span>
            </span>
            <input
              type="checkbox"
              checked={prefs.captions}
              onChange={(e) => updatePrefs({ captions: e.target.checked })}
              className="h-4 w-4 accent-accent"
            />
          </label>

          <label className="flex items-center justify-between gap-4 text-sm">
            <span>
              <strong className="block font-medium">Data saver</strong>
              <span className="text-xs text-muted">Prefer lower bandwidth streams.</span>
            </span>
            <input
              type="checkbox"
              checked={prefs.dataSaver}
              onChange={(e) => updatePrefs({ dataSaver: e.target.checked })}
              className="h-4 w-4 accent-accent"
            />
          </label>

          <label className="flex items-center justify-between gap-4 text-sm">
            <span className="font-medium">Preferred quality</span>
            <select
              value={prefs.quality}
              onChange={(e) =>
                updatePrefs({ quality: e.target.value as "Auto" | "1080p" | "720p" })
              }
              className="rounded-xl bg-bg px-3 py-2 text-xs text-white"
            >
              <option value="Auto">Auto</option>
              <option value="1080p">1080p</option>
              <option value="720p">720p</option>
            </select>
          </label>
        </section>
      </div>
    </div>
  );
}
