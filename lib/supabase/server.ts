import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { isSiteAdmin } from "./admin-access";
import { PORTAL_BROWSER_HEADER, portalBrowserProof } from "./portal-browser";

/**
 * Auth-aware Supabase client for server components, server actions, and route
 * handlers. Reads/writes the session cookie so we can check who is logged in.
 */
export async function getServerSupabase() {
  return getSessionSupabase(null);
}

/** Only server code supplies the browser proof used by the portal's RLS policies. */
export async function getPortalSupabase() {
  return getSessionSupabase(await portalBrowserProof());
}

async function getSessionSupabase(browserProof: string | null) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    global: browserProof ? { headers: { [PORTAL_BROWSER_HEADER]: browserProof } } : undefined,
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Called from a Server Component — safe to ignore; middleware refreshes.
        }
      },
    },
  });
}

/** Returns the logged-in user or null. */
export async function getCurrentUser() {
  const supabase = await getServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

export async function getSiteAdmin() {
  const user = await getCurrentUser();
  return isSiteAdmin(user) ? user : null;
}
