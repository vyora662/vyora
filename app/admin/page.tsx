import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import {
  AdminStudio,
  type AdminDrama,
  type AdminEpisode,
  type AdminFilm,
  type AdminGenre,
  type AdminSeason,
} from "@/components/admin-studio";
import { PageShell } from "@/components/ui";
import { getServerAuthUser } from "@/lib/auth/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const configured = isSupabaseConfigured();

  if (!configured) {
    return (
      <PageShell title="Admin Studio">
        <div className="space-y-3 rounded-3xl bg-surface p-6 text-sm">
          <p className="font-semibold">Supabase is not configured yet.</p>
          <p className="text-muted">
            Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
            <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> to <code>.env.local</code>, run the
            SQL migrations in <code>supabase/migrations/</code>, and promote your account to{" "}
            <code>admin</code> in the Supabase SQL Editor.
          </p>
        </div>
      </PageShell>
    );
  }

  const user = await getServerAuthUser();
  if (!user) {
    redirect("/login?next=/admin");
  }

  if (!user.isAdmin) {
    return (
      <PageShell title="Admin Studio">
        <div className="space-y-4 rounded-3xl bg-surface p-8">
          <div className="flex items-center gap-2 text-lg font-semibold text-accent">
            <ShieldAlert size={20} />
            Administrator access required
          </div>
          <p className="max-w-prose text-sm text-muted">
            Your account (<strong>{user.email}</strong>) does not have the <code>admin</code> role.
            Admin privileges cannot be self-assigned from the browser; ask the project owner to
            grant the role in the Supabase SQL Editor.
          </p>
          <Link href="/profile" className="inline-block text-sm underline">
            Back to Profile
          </Link>
        </div>
      </PageShell>
    );
  }

  const supabase = await createClient();
  if (!supabase) {
    redirect("/profile");
  }

  const [{ data: dramas }, { data: seasons }, { data: episodes }, { data: films }, { data: genres }] =
    await Promise.all([
      supabase.from("dramas").select("*").order("created_at", { ascending: false }),
      supabase.from("seasons").select("*").order("season_number", { ascending: true }),
      supabase.from("episodes").select("*").order("episode_number", { ascending: true }),
      supabase.from("films").select("*").order("created_at", { ascending: false }),
      supabase.from("genres").select("*").order("name", { ascending: true }),
    ]);

  return (
    <PageShell title="Admin Studio">
      <AdminStudio
        dramas={(dramas ?? []) as AdminDrama[]}
        seasons={(seasons ?? []) as AdminSeason[]}
        episodes={(episodes ?? []) as AdminEpisode[]}
        films={(films ?? []) as AdminFilm[]}
        genres={(genres ?? []) as AdminGenre[]}
      />
    </PageShell>
  );
}
