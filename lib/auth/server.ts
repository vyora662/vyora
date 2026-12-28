import { createClient } from "@/lib/supabase/server";

export interface AuthContextUser {
  id: string;
  email: string;
  displayName: string;
  username: string | null;
  avatarUrl: string | null;
  bio: string;
  isAdmin: boolean;
}

export async function getServerAuthUser(): Promise<AuthContextUser | null> {
  const supabase = await createClient();
  if (!supabase) return null;

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  const [{ data: profile }, { data: roles }] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name, username, avatar_url, bio")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id),
  ]);

  const isAdmin = Array.isArray(roles) && roles.some((r) => r.role === "admin");

  return {
    id: user.id,
    email: user.email ?? "",
    displayName:
      profile?.display_name ||
      user.user_metadata?.display_name ||
      (user.email ? user.email.split("@")[0] : "Viewer"),
    username: profile?.username ?? null,
    avatarUrl: profile?.avatar_url ?? null,
    bio: profile?.bio ?? "",
    isAdmin,
  };
}

export async function requireAdminUser(): Promise<AuthContextUser> {
  const user = await getServerAuthUser();
  if (!user || !user.isAdmin) {
    throw new Error("Unauthorized: administrator privileges required.");
  }
  return user;
}
