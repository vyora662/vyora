"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PageShell } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setError("Supabase environment variables are not configured yet.");
      return;
    }

    setLoading(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setLoading(false);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setDone(true);
    window.setTimeout(() => {
      router.push("/profile");
      router.refresh();
    }, 1200);
  };

  return (
    <PageShell title="Choose a new password">
      <form onSubmit={handleSubmit} className="max-w-md space-y-4 rounded-3xl bg-surface p-6">
        <label className="block space-y-1 text-xs text-muted">
          New Password
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 6 characters"
            className="w-full rounded-xl bg-bg p-3 text-sm text-white"
          />
        </label>

        <label className="block space-y-1 text-xs text-muted">
          Confirm Password
          <input
            type="password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Repeat your new password"
            className="w-full rounded-xl bg-bg p-3 text-sm text-white"
          />
        </label>

        {error && (
          <p role="alert" className="rounded-xl bg-accent/15 p-3 text-xs text-accent">
            {error}
          </p>
        )}

        {done && (
          <p role="status" className="rounded-xl bg-primary/20 p-3 text-xs text-white">
            Password updated. Redirecting to your profile...
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent disabled:opacity-60"
        >
          {loading ? "Updating..." : "Update Password"}
        </button>
      </form>
    </PageShell>
  );
}
