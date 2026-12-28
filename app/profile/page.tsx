import { ProfileClient } from "@/components/profile-client";
import { PageShell } from "@/components/ui";
import { getServerAuthUser } from "@/lib/auth/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await getServerAuthUser();
  return (
    <PageShell title="Profile">
      <ProfileClient user={user} supabaseConfigured={isSupabaseConfigured()} />
    </PageShell>
  );
}
