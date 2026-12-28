"use client";

import Link from "next/link";
import { useState } from "react";
import { PageShell } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const supabase = createClient();
    if (!supabase) {
      setError("Supabase environment variables are not configured yet.");
      return;
    }

    setLoading(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });
    setLoading(false);

    if (resetError) {
      setError(resetError.message);
      return;
    }

    setSent(true);
  };

  return (
    <PageShell title="Reset your password">
      <p className="max-w-prose text-sm text-muted">
        Enter your account email and we will send you a password reset link.
      </p>

      <form onSubmit={handleSubmit} className="max-w-md space-y-4 rounded-3xl bg-surface p-6">
        <label className="block space-y-1 text-xs text-muted">
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl bg-bg p-3 text-sm text-white"
          />
        </label>

        {error && (
          <p role="alert" className="rounded-xl bg-accent/15 p-3 text-xs text-accent">
            {error}
          </p>
        )}

        {sent && (
          <p role="status" className="rounded-xl bg-primary/20 p-3 text-xs text-white">
            If an account exists for that email, a reset link has been sent.
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent disabled:opacity-60"
        >
          {loading ? "Sending..." : "Send Reset Link"}
        </button>

        <p className="pt-2 text-xs text-muted">
          <Link href="/login" className="underline hover:text-white">
            Back to Sign In
          </Link>
        </p>
      </form>
    </PageShell>
  );
}
