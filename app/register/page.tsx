"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PageShell } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";

export default function RegisterPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");

    const supabase = createClient();
    if (!supabase) {
      setError("Supabase environment variables are not configured yet.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        data: {
          display_name: displayName.trim() || undefined,
        },
      },
    });
    setLoading(false);

    if (signUpError) {
      setError(signUpError.message);
      return;
    }

    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      setError("An account with this email already exists.");
      return;
    }

    if (data.session) {
      router.push("/profile");
      router.refresh();
      return;
    }

    setNotice("Check your inbox to confirm your email address, then sign in.");
  };

  return (
    <PageShell title="Create your VYORA account">
      <p className="max-w-prose text-sm text-muted">
        Start saving your favorite short dramas and syncing watch progress across devices.
      </p>

      <form onSubmit={handleSubmit} className="max-w-md space-y-4 rounded-3xl bg-surface p-6">
        <label className="block space-y-1 text-xs text-muted">
          Display Name
          <input
            type="text"
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="e.g. Nadia Kusuma"
            className="w-full rounded-xl bg-bg p-3 text-sm text-white"
          />
        </label>

        <label className="block space-y-1 text-xs text-muted">
          Email
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl bg-bg p-3 text-sm text-white"
          />
        </label>

        <label className="block space-y-1 text-xs text-muted">
          Password
          <input
            type="password"
            required
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 6 characters"
            className="w-full rounded-xl bg-bg p-3 text-sm text-white"
          />
        </label>

        {error && (
          <p role="alert" className="rounded-xl bg-accent/15 p-3 text-xs text-accent">
            {error}
          </p>
        )}

        {notice && (
          <p role="status" className="rounded-xl bg-primary/20 p-3 text-xs text-white">
            {notice}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent disabled:opacity-60"
        >
          {loading ? "Creating account..." : "Create Account"}
        </button>

        <p className="pt-2 text-xs text-muted">
          Already have an account?{" "}
          <Link href="/login" className="underline hover:text-white">
            Sign in
          </Link>
        </p>
      </form>
    </PageShell>
  );
}
