"use server";

import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { safeNext } from "@/lib/safe-next";

export type AuthState = { error?: string; ok?: string };

function friendly(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "That email and password don't match. Check them and try again.";
  if (m.includes("already registered") || m.includes("already been registered")) return "An account with this email already exists. Sign in instead.";
  if (m.includes("password")) return "Use a password with at least 6 characters.";
  if (m.includes("anonymous")) return "Guest mode is switched off on the server. Create an account instead.";
  if (m.includes("rate")) return "Too many attempts. Wait a minute and try again.";
  return message;
}

export async function signIn(_: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };
  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: friendly(error.message) };
  redirect(safeNext(String(form.get("next") ?? "")));
}

export async function signUp(_: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const displayName = String(form.get("displayName") ?? "").trim().slice(0, 40);
  if (!email || !password) return { error: "Enter an email and a password." };
  if (password.length < 6) return { error: "Use a password with at least 6 characters." };
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { display_name: displayName } } });
  if (error) return { error: friendly(error.message) };
  if (!data.session) return { ok: "Check your inbox to confirm your email, then sign in." };
  redirect(safeNext(String(form.get("next") ?? "")));
}

export async function continueAsGuest(form: FormData): Promise<void> {
  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.signInAnonymously();
  if (error) redirect(`/login?error=${encodeURIComponent(friendly(error.message))}`);
  redirect(safeNext(String(form.get("next") ?? "")));
}

export async function upgradeGuest(_: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || password.length < 6) return { error: "Enter an email and a password with at least 6 characters." };
  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.updateUser({ email, password });
  if (error) return { error: friendly(error.message) };
  return { ok: "Saved. Your guest work now belongs to this account." };
}

export async function signOut(): Promise<void> {
  const supabase = await createServerSupabase();
  await supabase.auth.signOut();
  redirect("/");
}
