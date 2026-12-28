"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { PageShell } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") ?? "/profile";
  const callbackError = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(
    callbackError ? "Authentication link expired or invalid. Please sign in again." : "",
  );

  const configured = isSupabaseConfigured();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const supabase = createClient();
    if (!supabase) {
      setError("Supabase environment variables are not configured yet.");
      return;
    }

    setLoading(true);
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setLoading(false);

    if (signInError) {
      setError(signInError.message);
      return;
    }

    const safeNext = nextUrl.startsWith("/") && !nextUrl.startsWith("//") ? nextUrl : "/profile";
    router.push(safeNext);
    router.refresh();
  };

  return (
    <PageShell title="Sign in to VYORA">
      <p className="max-w-prose text-sm text-muted">
        Access your library, watch progress, and profile across devices.
      </p>

      {!configured && (
        <div className="rounded-2xl border border-accent/40 bg-accent/10 p-4 text-sm text-white">
          Supabase is not configured in <code className="text-accent">.env.local</code>. Add{" "}
          <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
          <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> to enable authentication.
        </div>
      )}

      <form onSubmit={handleSubmit} className="max-w-md space-y-4 rounded-3xl bg-surface p-6">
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
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Your password"
            className="w-full rounded-xl bg-bg p-3 text-sm text-white"
          />
        </label>

        {error && (
          <p role="alert" className="rounded-xl bg-accent/15 p-3 text-xs text-accent">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent disabled:opacity-60"
        >
          {loading ? "Signing in..." : "Sign In"}
        </button>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-muted">
          <Link href="/forgot-password" className="underline hover:text-white">
            Forgot password?
          </Link>
          <Link href="/register" className="underline hover:text-white">
            Create an account
          </Link>
        </div>
      </form>
    </PageShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <PageShell title="Sign in to VYORA">
          <p className="text-sm text-muted">Loading...</p>
        </PageShell>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
