import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseEnv } from "./env";

/** Per-request Supabase client for server components, server actions and route handlers. */
export async function createServerSupabase() {
  // Read cookies first: it marks the route as per-request, so builds never try to prerender it.
  const cookieStore = await cookies();
  const { url, anon } = supabaseEnv();
  return createServerClient(url, anon, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a server component: cookies are read-only there; proxy.ts refreshes the session.
        }
      },
    },
  });
}
