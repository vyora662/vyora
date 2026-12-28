import { LibraryClient } from "@/components/library-client";
import { PageShell } from "@/components/ui";
import { getServerAuthUser } from "@/lib/auth/server";
import { getContentRepository } from "@/lib/repositories/content-repository";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

export default async function LibraryPage() {
  const [user, catalog] = await Promise.all([
    getServerAuthUser(),
    getContentRepository().searchContent(),
  ]);

  return (
    <PageShell title="Library">
      <LibraryClient
        catalog={catalog}
        isAuthenticated={Boolean(user)}
        supabaseConfigured={isSupabaseConfigured()}
      />
    </PageShell>
  );
}
