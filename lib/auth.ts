import "server-only";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";

export type SessionUser = { id: string; email: string | null; isGuest: boolean; displayName: string };

/** The signed-in user (verified with the auth server), or null. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const supabase = await createServerSupabase();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle();
  return {
    id: user.id,
    email: user.email ?? null,
    isGuest: Boolean(user.is_anonymous),
    displayName: profile?.display_name ?? (user.is_anonymous ? "Guest" : "Student"),
  };
}

export async function requireUser(next = "/app"): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}
