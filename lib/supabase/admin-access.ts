import type { User } from "@supabase/supabase-js";

export function isSiteAdmin(user: User | null): boolean {
  if (!user?.email_confirmed_at) return false;
  if (user.app_metadata?.role === "site_admin") return true;
  const allowed = (process.env.SITE_ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  return !!user.email && allowed.includes(user.email.toLowerCase());
}
